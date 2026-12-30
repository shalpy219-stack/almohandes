"use client";

import { useEffect, useState } from "react";

// Landing after Google sign-in via Neon Auth. Neon redirects here with a
// one-time `neon_auth_session_verifier`; our server redeems it (with the
// challenge cookie stored at flow start) and sets our own session cookie.
export default function NeonDonePage() {
  const [message, setMessage] = useState("جارٍ إتمام تسجيل الدخول بجوجل…");

  useEffect(() => {
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      const next = nextParam?.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";
      const verifier = params.get("neon_auth_session_verifier");
      try {
        if (!verifier) throw new Error("no_verifier");
        const bridge = await fetch("/api/auth/bridge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verifier }),
        });
        if (!bridge.ok) throw new Error("bridge_failed");
        window.location.href = next;
      } catch {
        setMessage("تعذر إتمام تسجيل الدخول بجوجل. جرّب البريد وكلمة المرور.");
        setTimeout(() => { window.location.href = "/login?error=google_auth_failed"; }, 2500);
      }
    })();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#071426] px-4 text-center text-white">
      <p className="text-lg font-bold">{message}</p>
    </main>
  );
}
