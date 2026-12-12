import type { ReactNode } from "react";

import { ReadOnlyGradePicker } from "@/features/guest/read-only-space";

export const metadata = {
  title: "Espace Élève",
};

export default async function StudentSpacePage(): Promise<ReactNode> {
  return <ReadOnlyGradePicker audience="Élève" />;
}
