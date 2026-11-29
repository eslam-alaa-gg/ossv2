import { readdir, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const wallpaperDirectory = path.join(root, "public", "focus-wallpapers");
const outputDirectory = path.join(root, "src", "generated");
const outputFile = path.join(outputDirectory, "focus-wallpapers.json");

let entries = [];
try {
  entries = await readdir(wallpaperDirectory, { withFileTypes: true });
} catch {
  entries = [];
}

const wallpapers = entries
  .filter((entry) => entry.isFile() && !entry.name.startsWith(".") && /^[A-Za-z0-9][A-Za-z0-9._-]*\.(mp4|svg)$/i.test(entry.name) && !entry.name.includes(".."))
  .map((entry) => ({
    file: entry.name,
    url: `/focus-wallpapers/${encodeURIComponent(entry.name)}`,
    type: entry.name.toLowerCase().endsWith(".mp4") ? "video" : "svg",
  }))
  .sort((a, b) => a.file.localeCompare(b.file));

await mkdir(outputDirectory, { recursive: true });
await writeFile(outputFile, `${JSON.stringify(wallpapers, null, 2)}\n`, "utf8");
console.log(`Generated Focus wallpaper manifest with ${wallpapers.length} shared asset(s).`);
