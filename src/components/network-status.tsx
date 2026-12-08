"use client";

import { useEffect, useState } from "react";

export function NetworkStatus() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  if (!offline) return null;
  return <div className="network-status feedback-glass" role="status"><span className="text-amber">You’re offline.</span> Your open page is still here. Reconnect before saving or asking Gemini.<button className="btn btn-ghost" type="button" onClick={() => window.location.reload()}>Reload page</button></div>;
}
