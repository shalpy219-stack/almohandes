import { NextResponse } from "next/server";

// Public Neon Auth base URL for the browser bridge page.
export async function GET() {
  return NextResponse.json({ baseUrl: process.env.NEON_AUTH_BASE_URL ?? "" });
}
