import { readdir } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const directory = path.join(process.cwd(), "public", "focus-wallpapers");
    const entries = await readdir(directory, { withFileTypes: true });
    const wallpapers = entries
      .filter((entry) => entry.isFile() && !entry.name.startsWith(".") && /^[A-Za-z0-9][A-Za-z0-9._-]*\.(mp4|svg)$/i.test(entry.name) && !entry.name.includes(".."))
      .map((entry) => ({
        file: entry.name,
        url: `/focus-wallpapers/${encodeURIComponent(entry.name)}`,
        type: entry.name.toLowerCase().endsWith(".mp4") ? "video" as const : "svg" as const,
      }))
      .sort((a, b) => a.file.localeCompare(b.file));

    return NextResponse.json({ wallpapers }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json({ wallpapers: [] }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }
}
