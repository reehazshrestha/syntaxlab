"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { scheduleBackgroundWork, warmRoute } from "@/lib/background-work";

function PendingIndicator() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return createPortal(<span role="status" className="route-pending feedback-glass"><span className="busy-spinner" aria-hidden="true" />Opening page…</span>, document.body);
}

export default function NavigationLink({ children, prefetch, onMouseEnter, onMouseLeave, onFocus, onBlur, ...props }: ComponentProps<typeof Link>) {
  const router = useRouter();
  const cancel = useRef<(() => void) | null>(null);
  function stop() { cancel.current?.(); cancel.current = null; }
  useEffect(() => () => cancel.current?.(), []);
  function intent() {
    stop();
    if (prefetch === false || typeof props.href !== "string" || process.env.NODE_ENV !== "production") return;
    const href = props.href;
    cancel.current = scheduleBackgroundWork(() => warmRoute(href, target => router.prefetch(target)), 150);
  }
  return <Link {...props} prefetch={prefetch ?? false}
    onMouseEnter={event => { onMouseEnter?.(event); if (!event.defaultPrevented) intent(); }}
    onMouseLeave={event => { onMouseLeave?.(event); stop(); }}
    onFocus={event => { onFocus?.(event); if (!event.defaultPrevented) intent(); }}
    onBlur={event => { onBlur?.(event); stop(); }}
  >{children}<PendingIndicator /></Link>;
}
