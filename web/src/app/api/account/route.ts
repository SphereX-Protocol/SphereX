import { NextRequest, NextResponse } from "next/server";
import { isAddress } from "viem";
import { fetchTeizaAccount } from "@/lib/teiza";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get("address") ?? "";
  if (!isAddress(address)) {
    return NextResponse.json({ error: "Valid 0x EVM address required" }, { status: 400 });
  }
  const summary = await fetchTeizaAccount(address);
  return NextResponse.json(summary);
}
