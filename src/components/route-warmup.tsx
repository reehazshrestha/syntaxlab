"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { scheduleBackgroundWork, warmRoute } from "@/lib/background-work";

/** At most two likely destinations, spaced apart; no rendering or runtime boot. */
export function RouteWarmup({ hrefs }: { hrefs: (string | null)[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const destinations = [...new Set(hrefs.filter((href): href is string => Boolean(href) && href !== pathname))].slice(0, 2).join("\n");
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const cancel = destinations.split("\n").filter(Boolean).map((href, index) =>
      scheduleBackgroundWork(() => warmRoute(href, target => router.prefetch(target)), 1800 + index * 1800));
    return () => cancel.forEach(stop => stop());
  }, [destinations, pathname, router]);
  return null;
}
