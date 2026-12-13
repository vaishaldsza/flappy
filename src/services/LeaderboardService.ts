import type { SupabaseClient } from "@supabase/supabase-js";
import { GameModeId } from "../game/config";
import { PlayerSaveData } from "../state/StorageAdapter";

export interface SubmitScoreInput {
  mode: GameModeId;
  worldId: string;
  pokemonId: string;
  score: number;
}

export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  mode: GameModeId;
  worldId: string;
  score: number;
  isCurrentUser?: boolean;
}

export interface LeaderboardService {
  submitScore(input: SubmitScoreInput): Promise<{ queued: boolean; error?: string }>;
  fetchTop(params: {
    mode: GameModeId;
    worldId?: string;
    limit?: number;
  }): Promise<LeaderboardEntry[]>;
  fetchMyRank(mode: GameModeId): Promise<LeaderboardEntry | null>;
}

const SCORE_QUEUE_KEY = "pokefly_score_queue_v1";

export class LocalLeaderboardService implements LeaderboardService {
  private readonly getSaveData: () => PlayerSaveData;

  constructor(getSaveData: () => PlayerSaveData) {
    this.getSaveData = getSaveData;
  }

  async submitScore(_input: SubmitScoreInput): Promise<{ queued: boolean }> {
    // Local best scores are already persisted via GameStore
    return { queued: false };
  }

  async fetchTop(params: {
    mode: GameModeId;
    worldId?: string;
    limit?: number;
  }): Promise<LeaderboardEntry[]> {
    const data = this.getSaveData();
    const best = data.bestScores[params.mode] ?? 0;
    if (best <= 0) return [];
    return [
      {
        rank: 1,
        displayName: data.profile.name || "Guest",
        mode: params.mode,
        worldId: params.worldId ?? data.selectedWorldId,
        score: best,
        isCurrentUser: true,
      },
    ];
  }

  async fetchMyRank(mode: GameModeId): Promise<LeaderboardEntry | null> {
    const rows = await this.fetchTop({ mode, limit: 1 });
    return rows[0] ?? null;
  }
}

export class SupabaseLeaderboardService implements LeaderboardService {
  private readonly client: SupabaseClient;
  private readonly userId: string;
  private readonly displayName: string;

  constructor(client: SupabaseClient, userId: string, displayName: string) {
    this.client = client;
    this.userId = userId;
    this.displayName = displayName;
  }

  async submitScore(input: SubmitScoreInput): Promise<{ queued: boolean; error?: string }> {
    await this.flushQueuedScores();

    const payload = {
      user_id: this.userId,
      mode: input.mode,
      world_id: input.worldId,
      pokemon_id: input.pokemonId,
      score: Math.max(0, Math.min(100000, Math.round(input.score))),
    };

    const { error } = await this.client.from("scores").insert(payload);
    if (error) {
      this.enqueueScore(input);
      return { queued: true, error: error.message };
    }
    return { queued: false };
  }

  async fetchTop(params: {
    mode: GameModeId;
    worldId?: string;
    limit?: number;
  }): Promise<LeaderboardEntry[]> {
    let query = this.client
      .from("leaderboard")
      .select("display_name, mode, world_id, score, rank")
      .eq("mode", params.mode)
      .order("rank", { ascending: true })
      .limit(params.limit ?? 50);

    if (params.worldId && params.worldId !== "all") {
      query = query.eq("world_id", params.worldId);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []).map((row) => ({
      rank: Number(row.rank),
      displayName: String(row.display_name ?? "Trainer"),
      mode: String(row.mode) as GameModeId,
      worldId: String(row.world_id ?? "sky"),
      score: Number(row.score ?? 0),
      isCurrentUser: String(row.display_name) === this.displayName,
    }));
  }

  async fetchMyRank(mode: GameModeId): Promise<LeaderboardEntry | null> {
    const { data, error } = await this.client
      .from("leaderboard")
      .select("display_name, mode, world_id, score, rank")
      .eq("mode", mode)
      .eq("display_name", this.displayName)
      .maybeSingle();

    if (error || !data) return null;
    return {
      rank: Number(data.rank),
      displayName: String(data.display_name ?? this.displayName),
      mode: String(data.mode) as GameModeId,
      worldId: String(data.world_id ?? "sky"),
      score: Number(data.score ?? 0),
      isCurrentUser: true,
    };
  }

  private enqueueScore(input: SubmitScoreInput): void {
    try {
      const raw = localStorage.getItem(SCORE_QUEUE_KEY);
      const list = raw ? (JSON.parse(raw) as SubmitScoreInput[]) : [];
      list.push(input);
      localStorage.setItem(SCORE_QUEUE_KEY, JSON.stringify(list.slice(-10)));
    } catch {
      // Ignore storage errors
    }
  }

  private async flushQueuedScores(): Promise<void> {
    try {
      const raw = localStorage.getItem(SCORE_QUEUE_KEY);
      if (!raw) return;
      const list = JSON.parse(raw) as SubmitScoreInput[];
      if (!Array.isArray(list) || list.length === 0) return;

      const remaining: SubmitScoreInput[] = [];
      for (const item of list) {
        const { error } = await this.client.from("scores").insert({
          user_id: this.userId,
          mode: item.mode,
          world_id: item.worldId,
          pokemon_id: item.pokemonId,
          score: Math.max(0, Math.min(100000, Math.round(item.score))),
        });
        if (error) remaining.push(item);
      }

      if (remaining.length === 0) {
        localStorage.removeItem(SCORE_QUEUE_KEY);
      } else {
        localStorage.setItem(SCORE_QUEUE_KEY, JSON.stringify(remaining));
      }
    } catch {
      // Ignore storage errors
    }
  }
}
