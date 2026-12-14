import type { SupabaseClient } from "@supabase/supabase-js";
import { GameModeId } from "../game/config";
import {
  createDefaultSaveData,
  LocalStorageAdapter,
  PlayerSaveData,
  PokemonMissionStats,
  StarterPokemonId,
  StorageAdapter,
  TrainerAvatar,
} from "./StorageAdapter";

export type SyncStatus = "synced" | "pending" | "offline";

const SYNC_QUEUE_KEY = "pokefly_sync_queue_v1";

interface PendingSyncItem {
  userId: string;
  data: PlayerSaveData;
  attempts: number;
}

export class SupabaseStorageAdapter implements StorageAdapter {
  private readonly client: SupabaseClient;
  private readonly userId: string;
  private readonly localCache: LocalStorageAdapter;
  private status: SyncStatus = "synced";
  private statusListeners = new Set<(s: SyncStatus) => void>();
  private debounceTimer: number | null = null;
  private retryTimer: number | null = null;

  constructor(
    client: SupabaseClient,
    userId: string,
    localCache = new LocalStorageAdapter()
  ) {
    this.client = client;
    this.userId = userId;
    this.localCache = localCache;
  }

  onStatusChange(fn: (s: SyncStatus) => void): () => void {
    this.statusListeners.add(fn);
    fn(this.status);
    return () => {
      this.statusListeners.delete(fn);
    };
  }

  getSyncStatus(): SyncStatus {
    return this.status;
  }

  private setStatus(next: SyncStatus): void {
    if (this.status === next) return;
    this.status = next;
    for (const fn of this.statusListeners) fn(next);
  }

  load(): PlayerSaveData {
    return this.localCache.load();
  }

  save(data: PlayerSaveData): void {
    this.localCache.save(data);
    this.enqueuePending(data);
    this.setStatus("pending");

    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      void this.flushPending();
    }, 600);
  }

  reset(): PlayerSaveData {
    const defaults = this.localCache.reset();
    void this.resetCloud();
    return defaults;
  }

  async loadFromCloud(): Promise<PlayerSaveData> {
    const defaults = createDefaultSaveData();

    const [profRes, currRes, pokeRes, progRes, worldRes, missRes, dailyRes, setRes, scoreRes] =
      await Promise.all([
        this.client
          .from("profiles")
          .select(
            "display_name, avatar, starter_pokemon_id, intro_completed, intro_replay_count, story_progress, created_at"
          )
          .eq("id", this.userId)
          .maybeSingle(),
        this.client
          .from("currencies")
          .select("coins, poke_balls")
          .eq("user_id", this.userId)
          .maybeSingle(),
        this.client
          .from("owned_pokemon")
          .select("pokemon_id, evolved")
          .eq("user_id", this.userId),
        this.client
          .from("pokemon_progress")
          .select("pokemon_id, ability_uses, best_score, bosses_defeated")
          .eq("user_id", this.userId),
        this.client.from("unlocked_worlds").select("world_id").eq("user_id", this.userId),
        this.client
          .from("mission_progress")
          .select("mission_id, date, progress, claimed")
          .eq("user_id", this.userId)
          .eq("date", defaults.dailyMissions.dateKey),
        this.client
          .from("daily_state")
          .select("streak, last_claim_date")
          .eq("user_id", this.userId)
          .maybeSingle(),
        this.client
          .from("settings")
          .select("muted, sfx_volume")
          .eq("user_id", this.userId)
          .maybeSingle(),
        this.client.from("scores").select("mode, score").eq("user_id", this.userId),
      ]);

    const errors = [
      profRes.error,
      currRes.error,
      pokeRes.error,
      progRes.error,
      worldRes.error,
      missRes.error,
      dailyRes.error,
      setRes.error,
      scoreRes.error,
    ].filter(Boolean);
    if (errors.length > 0) {
      this.setStatus("offline");
      throw new Error(errors[0]!.message);
    }

    const rawStarter = profRes.data?.starter_pokemon_id;
    const starterPokemonId: StarterPokemonId | null =
      rawStarter === "pikachu" || rawStarter === "pidgey" || rawStarter === "rowlet"
        ? rawStarter
        : null;

    const ownedPokemonIds = (pokeRes.data ?? []).map((r) => String(r.pokemon_id));
    if (ownedPokemonIds.length === 0) {
      ownedPokemonIds.push(starterPokemonId ?? "pikachu");
    }

    const evolvedPokemonIds = (pokeRes.data ?? [])
      .filter((r) => Boolean(r.evolved))
      .map((r) => String(r.pokemon_id));

    const unlockedWorldIds = (worldRes.data ?? []).map((r) => String(r.world_id));
    if (!unlockedWorldIds.includes("sky")) unlockedWorldIds.unshift("sky");

    const pokemonStats: Record<string, PokemonMissionStats> = {};
    for (const row of progRes.data ?? []) {
      pokemonStats[String(row.pokemon_id)] = {
        abilityUses: Number(row.ability_uses ?? 0),
        bestScore: Number(row.best_score ?? 0),
        bossesDefeated: Number(row.bosses_defeated ?? 0),
      };
    }

    const bestScores = { ...defaults.bestScores };
    for (const row of scoreRes.data ?? []) {
      const m = String(row.mode) as GameModeId;
      if (m in bestScores) {
        bestScores[m] = Math.max(bestScores[m] ?? 0, Number(row.score ?? 0));
      }
    }

    const progressMap: Record<string, number> = {};
    const claimedIds: string[] = [];
    for (const row of missRes.data ?? []) {
      const mid = String(row.mission_id);
      progressMap[mid] = Number(row.progress ?? 0);
      if (row.claimed) claimedIds.push(mid);
    }

    const rawAvatar = profRes.data?.avatar;
    const avatar: TrainerAvatar | null =
      rawAvatar === "boy" || rawAvatar === "girl" ? rawAvatar : null;
    const introCompleted = Boolean(profRes.data?.intro_completed ?? false);
    const introReplayCount = Number(profRes.data?.intro_replay_count ?? 0);
    const storyProgress = Number(profRes.data?.story_progress ?? (introCompleted ? 1 : 0));
    const createdAt = profRes.data?.created_at ? String(profRes.data.created_at) : null;

    this.setStatus("synced");

    return {
      saveVersion: defaults.saveVersion,
      profile: {
        id: this.userId,
        name: String(profRes.data?.display_name ?? "Trainer"),
        avatar,
        starterPokemonId,
        introCompleted,
        introReplayCount,
        createdAt,
        storyProgress,
      },
      trainerIntro: {
        avatar,
        starterPokemonId,
        introCompleted,
        introReplayCount,
        createdAt,
        storyProgress,
      },
      classicDifficulty: defaults.classicDifficulty,
      coins: Number(currRes.data?.coins ?? 0),
      pokeBalls: Number(currRes.data?.poke_balls ?? 0),
      ownedPokemonIds,
      evolvedPokemonIds,
      unlockedWorldIds,
      selectedPokemonId: ownedPokemonIds.includes(starterPokemonId ?? "")
        ? (starterPokemonId ?? defaults.selectedPokemonId)
        : (ownedPokemonIds[0] ?? defaults.selectedPokemonId),
      selectedMode: defaults.selectedMode,
      selectedWorldId: defaults.selectedWorldId,
      bestScores,
      completedChallenges: [],
      pokemonStats,
      dailyMissions: {
        ...defaults.dailyMissions,
        progress: progressMap,
        claimedIds,
        streak: Number(dailyRes.data?.streak ?? 1),
        lastActiveDate: dailyRes.data?.last_claim_date
          ? String(dailyRes.data.last_claim_date)
          : defaults.dailyMissions.lastActiveDate,
      },
      economy: defaults.economy,
      gacha: defaults.gacha,
      settings: {
        muted: Boolean(setRes.data?.muted ?? false),
        sfxVolume: Number(setRes.data?.sfx_volume ?? 1),
        screenShake: defaults.settings.screenShake,
        language: defaults.settings.language,
        display: defaults.settings.display,
      },
    };
  }

  async flushPending(): Promise<boolean> {
    const item = this.readPending();
    if (!item || item.userId !== this.userId) {
      this.setStatus("synced");
      return true;
    }

    try {
      await this.pushToCloud(item.data);
      this.clearPending();
      this.setStatus("synced");
      return true;
    } catch {
      this.setStatus("offline");
      const nextAttempts = item.attempts + 1;
      this.writePending({ ...item, attempts: nextAttempts });
      const delayMs = Math.min(30000, 1000 * Math.pow(2, nextAttempts));
      if (this.retryTimer !== null && typeof window !== "undefined") {
        window.clearTimeout(this.retryTimer);
      }
      if (typeof window !== "undefined") {
        this.retryTimer = window.setTimeout(() => {
          this.retryTimer = null;
          void this.flushPending();
        }, delayMs);
      }
      return false;
    }
  }

  async pushToCloud(data: PlayerSaveData): Promise<void> {
    const ops = [
      this.client.from("profiles").upsert({
        id: this.userId,
        display_name: data.profile.name.slice(0, 20) || "Trainer",
        avatar: data.trainerIntro.avatar,
        starter_pokemon_id: data.trainerIntro.starterPokemonId,
        intro_completed: data.trainerIntro.introCompleted,
        intro_replay_count: data.trainerIntro.introReplayCount,
        story_progress: data.trainerIntro.storyProgress,
      }),
      this.client.from("currencies").upsert({
        user_id: this.userId,
        coins: data.coins,
        poke_balls: data.pokeBalls,
      }),
      this.client.from("owned_pokemon").upsert(
        data.ownedPokemonIds.map((pid) => ({
          user_id: this.userId,
          pokemon_id: pid,
          evolved: data.evolvedPokemonIds.includes(pid),
        })),
        { onConflict: "user_id,pokemon_id" }
      ),
      this.client.from("unlocked_worlds").upsert(
        data.unlockedWorldIds.map((wid) => ({
          user_id: this.userId,
          world_id: wid,
        })),
        { onConflict: "user_id,world_id" }
      ),
      this.client.from("daily_state").upsert({
        user_id: this.userId,
        streak: data.dailyMissions.streak,
        last_claim_date: data.dailyMissions.lastActiveDate,
      }),
      this.client.from("settings").upsert({
        user_id: this.userId,
        muted: data.settings.muted,
        sfx_volume: data.settings.sfxVolume,
      }),
    ];

    const progEntries = Object.entries(data.pokemonStats);
    if (progEntries.length > 0) {
      ops.push(
        this.client.from("pokemon_progress").upsert(
          progEntries.map(([pid, s]) => ({
            user_id: this.userId,
            pokemon_id: pid,
            ability_uses: s.abilityUses,
            best_score: s.bestScore,
            bosses_defeated: s.bossesDefeated,
          })),
          { onConflict: "user_id,pokemon_id" }
        )
      );
    }

    const missionRows = data.dailyMissions.missionIds.map((mid) => ({
      user_id: this.userId,
      mission_id: mid,
      date: data.dailyMissions.dateKey,
      progress: data.dailyMissions.progress[mid] ?? 0,
      claimed: data.dailyMissions.claimedIds.includes(mid),
    }));
    if (missionRows.length > 0) {
      ops.push(
        this.client
          .from("mission_progress")
          .upsert(missionRows, { onConflict: "user_id,mission_id,date" })
      );
    }

    const results = await Promise.all(ops);
    const err = results.find((r) => r.error)?.error;
    if (err) throw new Error(err.message);
  }

  async resetCloud(): Promise<void> {
    try {
      await Promise.all([
        this.client.from("currencies").delete().eq("user_id", this.userId),
        this.client.from("owned_pokemon").delete().eq("user_id", this.userId),
        this.client.from("pokemon_progress").delete().eq("user_id", this.userId),
        this.client.from("unlocked_worlds").delete().eq("user_id", this.userId),
        this.client.from("mission_progress").delete().eq("user_id", this.userId),
        this.client.from("daily_state").delete().eq("user_id", this.userId),
        this.client.from("scores").delete().eq("user_id", this.userId),
      ]);
      this.clearPending();
      this.setStatus("synced");
    } catch {
      this.setStatus("offline");
    }
  }

  hasPendingSync(): boolean {
    const p = this.readPending();
    return Boolean(p && p.userId === this.userId);
  }

  dispose(): void {
    if (this.debounceTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(this.debounceTimer);
    }
    if (this.retryTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(this.retryTimer);
    }
  }

  private enqueuePending(data: PlayerSaveData): void {
    this.writePending({ userId: this.userId, data, attempts: 0 });
  }

  private readPending(): PendingSyncItem | null {
    try {
      const raw = localStorage.getItem(SYNC_QUEUE_KEY);
      return raw ? (JSON.parse(raw) as PendingSyncItem) : null;
    } catch {
      return null;
    }
  }

  private writePending(item: PendingSyncItem): void {
    try {
      localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(item));
    } catch {
      // Ignore storage errors
    }
  }

  private clearPending(): void {
    try {
      localStorage.removeItem(SYNC_QUEUE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
