import { NextResponse } from "next/server";
import { fetchTeizaDevnetStatus } from "@/lib/teiza";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await fetchTeizaDevnetStatus();
  return NextResponse.json(status);
}
