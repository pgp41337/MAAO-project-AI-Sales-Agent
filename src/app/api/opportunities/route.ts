import { NextResponse } from "next/server";
import { requireUser, json } from "@/lib/server";
import { listOpps } from "@/lib/store";
import { toRow } from "@/lib/rows";

export async function GET() {
  const user = await requireUser(); if (user instanceof NextResponse) return user;
  try {
    const opps = await listOpps(user.id);
    return json(opps.map(toRow));
  } catch (e) { return json({ error: (e as Error).message }, 500); }
}
