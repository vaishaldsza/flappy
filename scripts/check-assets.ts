import fs from "node:fs";
import path from "node:path";
import { BOSSES } from "../src/data/bosses.ts";
import { POKEMON_ROSTER } from "../src/data/pokemon.ts";
import { WORLDS } from "../src/data/worlds.ts";

export interface AssetCheckEntry {
  category: "pokemon" | "evolved" | "boss" | "world";
  id: string;
  filePath: string;
  status: "present" | "placeholder" | "warning";
  message: string;
}

export function readPngDimensions(filePath: string): { width: number; height: number } | null {
  try {
    const buf = fs.readFileSync(filePath);
    if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  } catch {
    return null;
  }
}

export function checkAssets(publicDir: string): AssetCheckEntry[] {
  const results: AssetCheckEntry[] = [];

  for (const p of POKEMON_ROSTER) {
    const basePath = path.join(publicDir, "assets", "pokemon", `${p.sprite}.png`);
    const expectedW = p.frames * p.frameSize;
    const expectedH = p.frameSize;
    if (fs.existsSync(basePath)) {
      const dims = readPngDimensions(basePath);
      if (dims && (dims.width !== expectedW || dims.height !== expectedH)) {
        results.push({
          category: "pokemon",
          id: p.id,
          filePath: basePath,
          status: "warning",
          message: `Expected ${expectedW}x${expectedH} (${p.frames} frames), found ${dims.width}x${dims.height}`,
        });
      } else {
        results.push({
          category: "pokemon",
          id: p.id,
          filePath: basePath,
          status: "present",
          message: "Loaded custom spritesheet",
        });
      }
    } else {
      results.push({
        category: "pokemon",
        id: p.id,
        filePath: basePath,
        status: "placeholder",
        message: "Using procedural placeholder",
      });
    }

    const evoPath = path.join(publicDir, "assets", "pokemon", `${p.sprite}-evolved.png`);
    results.push({
      category: "evolved",
      id: `${p.id}-evolved`,
      filePath: evoPath,
      status: fs.existsSync(evoPath) ? "present" : "placeholder",
      message: fs.existsSync(evoPath) ? "Loaded evolved spritesheet" : "Using procedural placeholder",
    });
  }

  for (const b of BOSSES) {
    const bossPath = path.join(publicDir, "assets", "bosses", `${b.sprite}.png`);
    results.push({
      category: "boss",
      id: b.id,
      filePath: bossPath,
      status: fs.existsSync(bossPath) ? "present" : "placeholder",
      message: fs.existsSync(bossPath) ? "Loaded custom boss sprite" : "Using procedural placeholder",
    });
  }

  for (const w of WORLDS) {
    const worldPath = path.join(publicDir, "assets", "worlds", w.id, "bg.png");
    results.push({
      category: "world",
      id: w.id,
      filePath: worldPath,
      status: fs.existsSync(worldPath) ? "present" : "placeholder",
      message: fs.existsSync(worldPath) ? "Loaded custom background" : "Using procedural parallax",
    });
  }

  return results;
}

const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].includes("check-assets");

if (isMain) {
  const entries = checkAssets(path.resolve(process.cwd(), "public"));
  console.table(entries.map(({ category, id, status, message }) => ({ category, id, status, message })));
}
