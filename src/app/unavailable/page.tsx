"use client";

import { RecoveryPanel } from "@/components/recovery-panel";

export default function UnavailablePage() {
  return <RecoveryPanel reset={() => window.location.reload()} />;
}
