import { createShimClient } from "@/lib/neon/shim";

// Service-role equivalent over Neon: unrestricted, server-only code paths.
export function createAdminClient() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return createShimClient({ user: null, admin: true });
}
