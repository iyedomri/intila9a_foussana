import { newDb } from "pg-mem";
import { describe, expect, it } from "vitest";

import { ensureDatabaseSchema } from "../../src/server/db/init";

const LEGACY_SCHEMA = `
  CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role VARCHAR(20) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(320) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    must_change_password BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ(3) DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES users (id),
    author_name VARCHAR(200) NOT NULL,
    author_role VARCHAR(20) NOT NULL,
    type VARCHAR(30) NOT NULL,
    audience VARCHAR(20) NOT NULL DEFAULT 'ALL',
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    subject VARCHAR(100) NOT NULL,
    grade SMALLINT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED',
    deleted_at TIMESTAMPTZ(3),
    created_at TIMESTAMPTZ(3) DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE post_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts (id),
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(127) NOT NULL,
    size INT NOT NULL,
    data_base64 TEXT
  );

  INSERT INTO users (id, role, first_name, last_name, email, password_hash)
  VALUES ('11111111-1111-1111-1111-111111111111', 'TEACHER', 'Nour', 'Trabelsi', 'teacher@legacy.local', 'x');

  INSERT INTO posts (id, author_id, author_name, author_role, type, audience, title, description, subject, grade)
  VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Nour', 'TEACHER', 'EXERCISE', 'STUDENTS', 'Avec fichier', 'd', 'Maths', 2);

  INSERT INTO posts (id, author_id, author_name, author_role, type, audience, title, description, subject, grade)
  VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'Nour', 'TEACHER', 'ANNOUNCEMENT', 'STUDENTS', 'Sans fichier', 'd', 'Vie scolaire', 3);

  INSERT INTO post_files (post_id, file_name, mime_type, size, data_base64)
  VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'lecon.pdf', 'application/pdf', 10, 'JVBERi0=');
`;

function createLegacyDatabase() {
  const memDb = newDb();
  memDb.public.registerFunction({
    name: "gen_random_uuid",
    impure: true,
    implementation: () => crypto.randomUUID(),
  });
  const Pool = memDb.adapters.createPg().Pool;
  return new Pool();
}

interface ModeRow {
  id: string;
  publication_type: string | null;
}

describe("publication_type migration on legacy databases", () => {
  it("adds the column, backfills legacy rows and is idempotent", async () => {
    const pool = createLegacyDatabase();
    await pool.query(LEGACY_SCHEMA);

    // Before the migration the legacy table has no publication_type column.
    const before = await pool.query("SELECT * FROM posts;");
    expect(Object.keys(before.rows[0] ?? {})).not.toContain("publication_type");

    // First run: introduce and backfill.
    expect(await ensureDatabaseSchema(pool)).toBe(true);

    const first = await pool.query<ModeRow>(
      "SELECT id, publication_type FROM posts ORDER BY title;",
    );
    const byId = new Map(first.rows.map((row) => [row.id, row.publication_type]));

    expect(byId.get("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")).toBe("PDF");
    expect(byId.get("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")).toBe("PUBLICATION");

    // An author deliberately removes a file from a document, then switches an
    // entry to a plain publication. The migration must not undo either change.
    await pool.query(
      "UPDATE posts SET publication_type = 'PUBLICATION' WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';",
    );
    await pool.query(
      "UPDATE posts SET publication_type = 'PDF' WHERE id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';",
    );

    // Second run: idempotent, no rewrites even though post_files still exists.
    expect(await ensureDatabaseSchema(pool)).toBe(true);

    const second = await pool.query<ModeRow>(
      "SELECT id, publication_type FROM posts ORDER BY title;",
    );
    const afterRerun = new Map(second.rows.map((row) => [row.id, row.publication_type]));

    expect(afterRerun.get("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")).toBe("PUBLICATION");
    expect(afterRerun.get("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")).toBe("PDF");

    // Every row is filled, so the NOT NULL constraint can hold.
    for (const value of afterRerun.values()) {
      expect(value).not.toBeNull();
    }
  });

  it("does not touch a database that already has the complete schema", async () => {
    const pool = createLegacyDatabase();
    await pool.query(LEGACY_SCHEMA);
    expect(await ensureDatabaseSchema(pool)).toBe(true);

    const first = await pool.query<ModeRow>(
      "SELECT id, publication_type FROM posts ORDER BY title;",
    );

    // A third call in the same process still succeeds (explicit pools are always
    // inspected, so this exercises the additive path again).
    expect(await ensureDatabaseSchema(pool)).toBe(true);

    const second = await pool.query<ModeRow>(
      "SELECT id, publication_type FROM posts ORDER BY title;",
    );

    expect(second.rows).toEqual(first.rows);
  });
});

describe("publication_type check constraint", () => {
  it("rejects an unsupported mode while accepting both supported ones", async () => {
    const pool = createLegacyDatabase();
    await pool.query(LEGACY_SCHEMA);
    await ensureDatabaseSchema(pool);

    await expect(
      pool.query(
        "INSERT INTO posts (author_id, author_name, author_role, type, audience, title, description, subject, grade, publication_type) VALUES ('11111111-1111-1111-1111-111111111111','Nour','TEACHER','EXERCISE','STUDENTS','Invalide','d','Maths',1,'VIDEO');",
      ),
    ).rejects.toThrow();

    await pool.query(
      "INSERT INTO posts (author_id, author_name, author_role, type, audience, title, description, subject, grade, publication_type) VALUES ('11111111-1111-1111-1111-111111111111','Nour','TEACHER','EXERCISE','STUDENTS','Valide','d','Maths',1,'PUBLICATION');",
    );

    const rows = await pool.query<{ count: string }>(
      "SELECT COUNT(*) AS count FROM posts WHERE title = 'Valide';",
    );
    expect(Number(rows.rows[0]?.count ?? 0)).toBe(1);
  });
});
