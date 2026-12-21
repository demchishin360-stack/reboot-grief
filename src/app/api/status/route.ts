import { NextResponse } from "next/server";
import { getServerStatus } from "@/lib/status";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const status = await getServerStatus();
    return NextResponse.json(status, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" },
    });
  } catch {
    return NextResponse.json(
      { online: false, players: 0, max: 0, modes: [], fetchedAt: Date.now(), error: true },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}
