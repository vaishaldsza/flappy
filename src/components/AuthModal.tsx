import React, { useEffect, useState } from "react";
import { AuthService, AuthUser, validateDisplayName } from "../services/AuthService";

interface AuthModalProps {
  auth: AuthService;
  user: AuthUser | null;
  onClose: () => void;
  onDisplayNameUpdated: (name: string) => void;
  onSignedOut: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  auth,
  user,
  onClose,
  onDisplayNameUpdated,
  onSignedOut,
}) => {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const configured = auth.isConfigured();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!email.trim() || password.length < 6) {
      setError("Enter a valid email and a password (min 6 characters).");
      return;
    }

    if (mode === "signup") {
      const nameErr = validateDisplayName(displayName);
      if (nameErr) {
        setError(nameErr);
        return;
      }
    }

    setLoading(true);
    const res =
      mode === "signin"
        ? await auth.signInWithEmail(email, password)
        : await auth.signUpWithEmail(email, password, displayName);
    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else if (mode === "signup") {
      setMessage("Account created! Check your email if confirmation is required.");
    } else {
      onClose();
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setMessage(null);
    const nameErr = validateDisplayName(displayName);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    setLoading(true);
    const res = await auth.updateDisplayName(user.id, displayName);
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else {
      onDisplayNameUpdated(displayName.trim());
      setMessage("Display name updated!");
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Account">
      <div className="modal-card auth-card">
        <div className="auth-header">
          <h3>{user ? "Trainer Account" : "Cloud Save & Auth"}</h3>
          <button type="button" className="mini-btn" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        {!configured ? (
          <div className="auth-not-configured">
            <p className="info-note">Cloud save not configured.</p>
            <p className="info-note">
              Running in offline Guest Mode with localStorage. Add Supabase env vars to enable cloud
              sync and global leaderboards.
            </p>
            <button type="button" className="primary-cta full-width" onClick={onClose}>
              Continue as Guest
            </button>
          </div>
        ) : user ? (
          <div className="auth-signed-in">
            <form onSubmit={handleSaveName} className="auth-form">
              <label className="auth-label" htmlFor="edit-display-name">
                Display Name (3–20 chars)
              </label>
              <input
                id="edit-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={20}
                className="auth-input"
              />
              {error && <p className="auth-error">{error}</p>}
              {message && <p className="auth-success">{message}</p>}
              <button type="submit" className="primary-cta" disabled={loading}>
                {loading ? "Saving..." : "Save Name"}
              </button>
            </form>
            <button
              type="button"
              className="danger-btn full-width"
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                await auth.signOut();
                setLoading(false);
                onSignedOut();
                onClose();
              }}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <div className="auth-forms">
            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab${mode === "signin" ? " active" : ""}`}
                onClick={() => {
                  setMode("signin");
                  setError(null);
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`auth-tab${mode === "signup" ? " active" : ""}`}
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {mode === "signup" && (
                <input
                  type="text"
                  placeholder="Display Name (3-20 chars)"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={20}
                  className="auth-input"
                  aria-label="Display Name"
                />
              )}
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="auth-input"
                aria-label="Email"
              />
              <input
                type="password"
                placeholder="Password (min 6 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="auth-input"
                aria-label="Password"
              />
              {error && <p className="auth-error">{error}</p>}
              {message && <p className="auth-success">{message}</p>}
              <button type="submit" className="primary-cta" disabled={loading}>
                {loading ? "Please wait..." : mode === "signin" ? "Sign In" : "Create Account"}
              </button>
            </form>

            <button
              type="button"
              className="secondary-cta full-width"
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                const res = await auth.signInWithGoogle();
                setLoading(false);
                if (res.error) setError(res.error);
              }}
            >
              Continue with Google
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
