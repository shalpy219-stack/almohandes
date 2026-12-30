import { cookies } from "next/headers";
import { createShimClient } from "@/lib/neon/shim";
import { SESSION_COOKIE, loadUser, parseSessionToken } from "@/lib/neon/auth";

// Session client over Neon (replaces Supabase server client).
export async function createClient() {
  const cookieStore = await cookies();
  const parsed = parseSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  const user = parsed ? await loadUser(parsed.uid) : null;
  return createShimClient({
    user,
    admin: false,
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: (name, value, options) => {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // Server Components cannot always write response cookies.
      }
    },
  });
}
