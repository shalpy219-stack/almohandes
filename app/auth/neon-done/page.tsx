"use client";

import { useEffect, useRef, useState } from "react";

// Landing after Google sign-in via Neon Auth. Neon redirects here with a
// one-time `neon_auth_session_verifier`; our server redeems it (with the
// challenge cookie stored at flow start) and sets our own session cookie.
export default function NeonDonePage() {
  const [message, setMessage] = useState("جارٍ إتمام تسجيل الدخول بجوجل…");
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      const next = nextParam?.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";
      const verifier = params.get("neon_auth_session_verifier");
      try {
        if (!verifier) throw new Error("no_verifier");
        const bridge = await fetch("/api/auth/bridge", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verifier }),
        });
        if (!bridge.ok) {
          const err = (await bridge.json().catch(() => ({}))) as { errorCode?: string };
          console.error("[auth/neon-done] bridge failed:", bridge.status, err.errorCode ?? "unknown");
          throw new Error(err.errorCode ?? "bridge_failed");
        }
        window.location.replace(next);
      } catch {
        setMessage("تعذر إتمام تسجيل الدخول بجوجل. جرّب البريد وكلمة المرور.");
        setTimeout(() => { window.location.replace("/login?error=google_auth_failed"); }, 2500);
      }
    })();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#071426] px-4 text-center text-white">
      <p className="text-lg font-bold">{message}</p>
    </main>
  );
}
