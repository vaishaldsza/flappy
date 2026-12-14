import Phaser from "phaser";
import { POKEMON_ROSTER, Pokemon, TYPE_COLORS } from "../../data/pokemon";
import { AvailableAssets } from "./BootScene";

interface PreloadData {
  available?: AvailableAssets;
}

export function generatePokemonPlaceholder(
  scene: Phaser.Scene,
  pokemon: Pokemon,
  key: string,
  evolved: boolean
): void {
  const size = pokemon.frameSize;
  const frames = pokemon.frames;
  const totalW = size * frames;

  const canvasTex = scene.textures.createCanvas(key, totalW, size);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  const color = TYPE_COLORS[pokemon.type].hex;
  const wingOffsets = [-7, -2, 6, -2];

  for (let f = 0; f < frames; f++) {
    const ox = f * size;
    const cx = ox + size / 2;
    const cy = size / 2;
    const wingY = wingOffsets[f % wingOffsets.length] ?? 0;

    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = evolved ? "#facc15" : "#332233";
    ctx.lineWidth = evolved ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(cx - 10, cy + wingY, 9, 5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx + 7, cy - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.beginPath();
    ctx.arc(cx + 8, cy - 4, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#1f2937";
    const label = evolved ? `${pokemon.evolutions[0].name}` : pokemon.name;
    ctx.strokeText(label, cx, cy + size * 0.42);
    ctx.fillStyle = evolved ? "#fde047" : "#ffffff";
    ctx.fillText(label, cx, cy + size * 0.42);
    ctx.restore();
  }

  canvasTex.refresh();
  for (let f = 0; f < frames; f++) {
    canvasTex.add(f, 0, f * size, 0, size, size);
  }
}

export function ensurePokemonTextureAndAnim(
  scene: Phaser.Scene,
  pokemon: Pokemon,
  evolved: boolean
): { key: string; animKey: string } {
  const key = evolved ? `pokemon-${pokemon.id}-evolved` : `pokemon-${pokemon.id}`;
  const animKey = evolved ? `poke-fly-${pokemon.id}-evolved` : `poke-fly-${pokemon.id}`;
  if (!scene.textures.exists(key)) {
    generatePokemonPlaceholder(scene, pokemon, key, evolved);
  }
  if (!scene.anims.exists(animKey)) {
    scene.anims.create({
      key: animKey,
      frames: scene.anims.generateFrameNumbers(key, { start: 0, end: pokemon.frames - 1 }),
      frameRate: 10,
      repeat: -1,
    });
  }
  return { key, animKey };
}

export class PreloadScene extends Phaser.Scene {
  private failedKeys = new Set<string>();
  private available: AvailableAssets = {
    pokemon: new Set(),
    evolvedPokemon: new Set(),
    worlds: new Set(),
    bosses: new Set(),
  };

  constructor() {
    super("PreloadScene");
  }

  init(data?: PreloadData): void {
    this.available = data?.available ?? {
      pokemon: new Set(),
      evolvedPokemon: new Set(),
      worlds: new Set(),
      bosses: new Set(),
    };
    this.failedKeys.clear();
  }

  preload(): void {
    this.load.on("loaderror", (file: Phaser.Loader.File) => {
      this.failedKeys.add(file.key);
    });

    for (const p of POKEMON_ROSTER) {
      if (this.available.pokemon.has(p.id)) {
        this.load.spritesheet(`pokemon-${p.id}`, `/assets/pokemon/${p.sprite}.png`, {
          frameWidth: p.frameSize,
          frameHeight: p.frameSize,
        });
      }
      if (this.available.evolvedPokemon.has(p.id)) {
        this.load.spritesheet(
          `pokemon-${p.id}-evolved`,
          `/assets/pokemon/${p.sprite}-evolved.png`,
          { frameWidth: p.frameSize, frameHeight: p.frameSize }
        );
      }
    }

    for (const worldId of this.available.worlds) {
      this.load.image(`world-bg-${worldId}`, `/assets/worlds/${worldId}/bg.png`);
    }

    for (const bossId of this.available.bosses) {
      this.load.image(`boss-${bossId}`, `/assets/bosses/${bossId}.png`);
    }
  }

  create(): void {
    // Eagerly prepare any loaded PNG spritesheets plus the 3 starter Pokémon for instant boot.
    // All other Pokémon in the 117-entry roster lazily generate their animated sprites on first select.
    const eagerIds = new Set<string>(["pikachu", "pidgey", "rowlet"]);
    for (const p of POKEMON_ROSTER) {
      if (this.available.pokemon.has(p.id) || eagerIds.has(p.id)) {
        const baseKey = `pokemon-${p.id}`;
        if (this.failedKeys.has(baseKey) && this.textures.exists(baseKey)) {
          this.textures.remove(baseKey);
        }
        ensurePokemonTextureAndAnim(this, p, false);
      }
      if (this.available.evolvedPokemon.has(p.id) || eagerIds.has(p.id)) {
        const evoKey = `pokemon-${p.id}-evolved`;
        if (this.failedKeys.has(evoKey) && this.textures.exists(evoKey)) {
          this.textures.remove(evoKey);
        }
        ensurePokemonTextureAndAnim(this, p, true);
      }
    }

    this.scene.start("GameScene");
  }
}
