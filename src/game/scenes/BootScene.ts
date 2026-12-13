import Phaser from "phaser";
import { BOSSES } from "../../data/bosses";
import { POKEMON_ROSTER } from "../../data/pokemon";
import { WORLDS } from "../../data/worlds";

export interface AvailableAssets {
  pokemon: Set<string>;
  evolvedPokemon: Set<string>;
  worlds: Set<string>;
  bosses: Set<string>;
}

async function probeImage(url: string, signal: AbortSignal): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD", signal });
    const ct = res.headers.get("content-type") ?? "";
    return res.ok && ct.startsWith("image/");
  } catch {
    return false;
  }
}

export class BootScene extends Phaser.Scene {
  private abortController: AbortController | null = null;

  constructor() {
    super("BootScene");
  }

  create(): void {
    this.abortController = new AbortController();
    const signal = this.abortController.signal;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.abortController?.abort();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.abortController?.abort();
    });

    void this.probeAllAssets(signal);
  }

  private async probeAllAssets(signal: AbortSignal): Promise<void> {
    const available: AvailableAssets = {
      pokemon: new Set(),
      evolvedPokemon: new Set(),
      worlds: new Set(),
      bosses: new Set(),
    };

    const tasks: Array<Promise<void>> = [
      ...POKEMON_ROSTER.map(async (p) => {
        if (await probeImage(`/assets/pokemon/${p.sprite}.png`, signal)) {
          available.pokemon.add(p.id);
        }
        if (await probeImage(`/assets/pokemon/${p.sprite}-evolved.png`, signal)) {
          available.evolvedPokemon.add(p.id);
        }
      }),
      ...WORLDS.map(async (w) => {
        if (await probeImage(`/assets/worlds/${w.id}/bg.png`, signal)) {
          available.worlds.add(w.id);
        }
      }),
      ...BOSSES.map(async (b) => {
        if (await probeImage(`/assets/bosses/${b.sprite}.png`, signal)) {
          available.bosses.add(b.id);
        }
      }),
    ];

    await Promise.all(tasks);

    if (signal.aborted || !this.sys || !this.scene?.manager) {
      return;
    }
    this.scene.start("PreloadScene", { available });
  }
}
