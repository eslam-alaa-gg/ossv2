import wallpapers from "@/generated/focus-wallpapers.json";
import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({ wallpapers }, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
  });
}
