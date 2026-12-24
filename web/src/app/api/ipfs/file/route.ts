import { NextRequest, NextResponse } from "next/server";
import { pinFileToIpfs } from "@/lib/ipfs";
import { checkRateLimit } from "@/lib/rateLimit";
import { getSessionFromRequest } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_BYTES = 3 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "ipfs-file", 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Upload rate limit exceeded. Please wait a minute." },
      { status: 429 }
    );
  }

  if (process.env.REQUIRE_SIWE_AUTH === "true") {
    const session = await getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "SIWE sign-in required to upload files." },
        { status: 401 }
      );
    }
  }
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "Missing image file" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: "Only PNG, JPG, WebP, or GIF images are supported" },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ ok: false, error: "Max file size is 3 MB" }, { status: 413 });
    }

    const arrayBuf = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);
    const result = await pinFileToIpfs(bytes, file.name || "avatar.png", file.type);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to pin file" },
      { status: 500 }
    );
  }
}
