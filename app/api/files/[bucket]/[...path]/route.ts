import { NextResponse, type NextRequest } from "next/server";
import { query } from "@/lib/neon/db";
import { verifyFileSignature } from "@/lib/neon/auth";

// Serves files stored in Neon app_files. Public buckets are open;
// payment-proofs requires a signed URL (exp + sig).
const PUBLIC_BUCKETS = new Set(["product-images", "trust-wall", "hero-offers"]);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bucket: string; path: string[] }> },
) {
  const { bucket, path: segments } = await params;
  const path = segments.map(decodeURIComponent).join("/");
  if (!PUBLIC_BUCKETS.has(bucket)) {
    const ok = verifyFileSignature(
      bucket,
      path,
      request.nextUrl.searchParams.get("exp"),
      request.nextUrl.searchParams.get("sig"),
    );
    if (!ok) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const rows = await query<{ content_type: string; data: Buffer }>(
    `select content_type, data from app_files where bucket = $1 and path = $2`,
    [bucket, path],
  );
  if (!rows.length) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return new NextResponse(new Uint8Array(rows[0].data), {
    headers: {
      "Content-Type": rows[0].content_type,
      "Cache-Control": PUBLIC_BUCKETS.has(bucket) ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}
