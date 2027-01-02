import { NextResponse } from "next/server";
import { getPublishedV3PublicConfig } from "@/lib/v3PublicConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await getPublishedV3PublicConfig();
  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
