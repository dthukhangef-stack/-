import { NextResponse } from "next/server";
import { getUkladSnapshot, runUkladAction } from "@/lib/uklad-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await getUkladSnapshot();
    return NextResponse.json({ ok: true, snapshot });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const snapshot = await runUkladAction(body);
    return NextResponse.json({ ok: true, snapshot });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Mutation error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
