"use client";

// Browser client shim (Neon migration): only Google OAuth start and
// sign-out are used from the browser; both go through our API routes.
export function createClient() {
  return {
    auth: {
      async signInWithOAuth({ options }: { provider: string; options?: { redirectTo?: string; queryParams?: Record<string, string> } }) {
        const next = options?.redirectTo
          ? new URL(options.redirectTo).searchParams.get("next") ?? "/dashboard"
          : "/dashboard";
        const res = await fetch("/api/auth/google", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ next }),
        });
        const data = await res.json().catch(() => ({}));
        if (data.url) window.location.href = data.url;
        else return { data: {}, error: { message: data.error ?? "google_failed" } };
        return { data: {}, error: null };
      },
      async signOut() {
        await fetch("/api/auth/signout", { method: "POST" }).catch(() => null);
        return { error: null };
      },
    },
  };
}
