import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Pool } from "pg";

import { getDatabasePool, isDatabaseConfigured } from "./pool";
import { seedDatabase } from "./seed";

let hasInitialized = false;

/**
 * Idempotent upgrades for databases created by an earlier schema version.
 * `CREATE TABLE IF NOT EXISTS` in schema.sql never alters an existing table, so
 * newly introduced columns are added here before the application reads them.
 */
async function ensureAdditiveSchema(pool: Pool): Promise<void> {
  // The column is introduced as nullable so existing rows can be classified
  // before the NOT NULL constraint is restored.
  await pool.query(
    "ALTER TABLE posts ADD COLUMN IF NOT EXISTS publication_type VARCHAR(20);",
  );

  // Legacy rows are backfilled once: PDF documents keep their attached file,
  // everything else is a plain publication. The NULL guard makes this
  // idempotent, so a restart never overwrites an author's later mode choice.
  await pool.query(
    "UPDATE posts SET publication_type = 'PDF' WHERE publication_type IS NULL AND id IN (SELECT post_id FROM post_files);",
  );
  await pool.query(
    "UPDATE posts SET publication_type = 'PUBLICATION' WHERE publication_type IS NULL;",
  );

  await pool.query(
    "ALTER TABLE posts ALTER COLUMN publication_type SET NOT NULL;",
  );
  await pool.query(
    "ALTER TABLE posts ALTER COLUMN publication_type SET DEFAULT 'PDF';",
  );

  // PostgreSQL has no ADD CONSTRAINT IF NOT EXISTS; a duplicate_object error
  // simply means the database was already migrated.
  try {
    await pool.query(
      "ALTER TABLE posts ADD CONSTRAINT posts_publication_type_check CHECK (publication_type IN ('PDF', 'PUBLICATION'));",
    );
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code !== "42710" && code !== "42P07") {
      throw error;
    }
  }
}

export async function ensureDatabaseSchema(poolInstance?: Pool): Promise<boolean> {
  if (!isDatabaseConfigured() && !poolInstance) {
    return false;
  }

  // An explicit pool (tests, one-off scripts) must always be inspected: the
  // process-wide flag only describes the application's own connection.
  if (hasInitialized && !poolInstance) {
    return true;
  }

  const pool = poolInstance ?? getDatabasePool();

  try {
    // Check if tables already exist
    const checkResult = await pool.query<{ exists: boolean }>(`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'posts'
      );
    `);

    const tablesExist = checkResult.rows[0]?.exists ?? false;

    if (!tablesExist) {
      // Load and execute schema.sql
      const schemaPath = join(process.cwd(), "src/server/db/schema.sql");
      const ddl = readFileSync(schemaPath, "utf8");
      await pool.query(ddl);

      // Seed default Director, Teacher, and meeting notice
      await seedDatabase(pool);
    } else {
      await ensureAdditiveSchema(pool);
    }

    hasInitialized = true;
    return true;
  } catch (error) {
    console.error("[Database Schema Init Failed]", error);
    return false;
  }
}
