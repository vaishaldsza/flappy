import type { AuthChangeEvent, Session, SupabaseClient } from "@supabase/supabase-js";
import { isCloudEnabled, supabase } from "./supabase";

export interface AuthUser {
  id: string;
  displayName: string;
}

export function sanitizeDisplayName(raw: string): string {
  return raw.replace(/[<>]/g, "").trim().slice(0, 20);
}

export function validateDisplayName(raw: string): string | null {
  const clean = sanitizeDisplayName(raw);
  if (clean.length < 3 || clean.length > 20) {
    return "Display name must be 3 to 20 characters.";
  }
  return null;
}

export class AuthService {
  private readonly client: SupabaseClient | null;

  constructor(client: SupabaseClient | null = supabase) {
    this.client = client;
  }

  isConfigured(): boolean {
    return this.client !== null && isCloudEnabled;
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    if (!this.client) return null;
    const { data, error } = await this.client.auth.getSession();
    if (error || !data.session?.user) return null;
    return this.mapSessionUser(data.session);
  }

  onAuthStateChange(cb: (user: AuthUser | null) => void): () => void {
    if (!this.client) return () => {};
    const { data } = this.client.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        cb(session ? this.mapSessionUser(session) : null);
      }
    );
    return () => {
      data.subscription.unsubscribe();
    };
  }

  async signInWithEmail(email: string, password: string): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Cloud save not configured." };
    const { error } = await this.client.auth.signInWithPassword({ email: email.trim(), password });
    return { error: error ? error.message : null };
  }

  async signUpWithEmail(
    email: string,
    password: string,
    displayName: string
  ): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Cloud save not configured." };
    const nameErr = validateDisplayName(displayName);
    if (nameErr) return { error: nameErr };
    const cleanName = sanitizeDisplayName(displayName);

    const { data, error } = await this.client.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: cleanName } },
    });
    if (error) return { error: error.message };
    if (data.user) {
      await this.client.from("profiles").upsert({ id: data.user.id, display_name: cleanName });
    }
    return { error: null };
  }

  async signInWithGoogle(): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Cloud save not configured." };
    const { error } = await this.client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    return { error: error ? error.message : null };
  }

  async updateDisplayName(userId: string, displayName: string): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Cloud save not configured." };
    const nameErr = validateDisplayName(displayName);
    if (nameErr) return { error: nameErr };
    const cleanName = sanitizeDisplayName(displayName);
    const { error } = await this.client
      .from("profiles")
      .upsert({ id: userId, display_name: cleanName });
    return { error: error ? error.message : null };
  }

  async signOut(): Promise<void> {
    if (!this.client) return;
    await this.client.auth.signOut();
  }

  private mapSessionUser(session: Session): AuthUser {
    const metaName = (session.user.user_metadata?.display_name as string | undefined) ?? "Trainer";
    return {
      id: session.user.id,
      displayName: sanitizeDisplayName(metaName) || "Trainer",
    };
  }
}

export const authService = new AuthService();
