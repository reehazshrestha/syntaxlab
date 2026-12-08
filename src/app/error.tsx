"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { RecoveryPanel } from "@/components/recovery-panel";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  return <RecoveryPanel reset={() => startTransition(() => { router.refresh(); reset(); })} digest={error.digest} />;
}
