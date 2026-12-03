import React from "react";
import { getUkladSnapshot } from "@/lib/uklad-server";
import { UkladShell } from "@/components/uklad/UkladShell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const snapshot = await getUkladSnapshot();
  return <UkladShell initialSnapshot={snapshot} />;
}
