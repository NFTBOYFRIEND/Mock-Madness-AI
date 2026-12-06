"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthGateProps = { children: React.ReactNode };

export default function AuthGate({ children }: AuthGateProps) {
  const supabase = getSupabaseBrowserClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const acceptUser = useCallback(async (user: User | null) => {
    if (user?.email && !user.email.toLowerCase().endsWith("@gmail.com")) {
      await supabase?.auth.signOut();
      setSession(null);
      setMessage("Mock Madness currently accepts Gmail addresses only. Please choose a @gmail.com account.");
      return;
    }
    setMessage("");
  }, [supabase]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let alive = true;
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!alive) return;
      if (error) setMessage(error.message);
      if (data.session?.user) await acceptUser(data.session.user);
      if (alive) {
        const { data: current } = await supabase.auth.getSession();
        setSession(current.session);
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      setSession(nextSession);
      if (nextSession?.user?.email && !nextSession.user.email.toLowerCase().endsWith("@gmail.com")) {
        window.setTimeout(() => {
          void supabase.auth.signOut();
          setSession(null);
          setMessage("Mock Madness currently accepts Gmail addresses only. Please choose a @gmail.com account.");
        }, 0);
      }
    });

    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase, acceptUser]);

  async function signInWithGoogle() {
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setMessage(error.message);
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setSession(null);
    setBusy(false);
    if (error) setMessage(error.message);
  }

  if (loading) {
    return <div style={styles.screen}><div style={styles.card}><div style={styles.mark}>M</div><p style={styles.muted}>Checking your session…</p></div></div>;
  }

  if (!session) {
    return (
      <main style={styles.screen}>
        <section style={styles.card}>
          <div style={styles.mark}>M</div>
          <p style={styles.eyebrow}>YOUR EXAM PREPARATION WORKSPACE</p>
          <h1 style={styles.heading}>Welcome to Mock Madness</h1>
          <p style={styles.muted}>Sign in with your Gmail account to continue your preparation and keep your progress in sync.</p>
          {!supabase && <p style={styles.error}>Supabase environment variables are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel, then redeploy.</p>}
          {message && <p style={styles.error}>{message}</p>}
          <button type="button" disabled={!supabase || busy} onClick={signInWithGoogle} style={styles.googleButton}>
            <GoogleIcon /> {busy ? "Connecting…" : "Continue with Google"}
          </button>
          <p style={styles.footnote}>Only Google accounts with an @gmail.com address are currently accepted.</p>
        </section>
      </main>
    );
  }

  return (
    <>
      <div style={styles.sessionBar}>
        <span>Signed in as <strong>{session.user.email}</strong></span>
        <button type="button" onClick={signOut} disabled={busy} style={styles.signOut}>{busy ? "Signing out…" : "Sign out"}</button>
      </div>
      {children}
    </>
  );
}

function GoogleIcon() {
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.91c-.58 2.96-2.26 5.48-4.75 7.18l7.27 5.64c4.25-3.92 6.7-9.7 6.7-17.29Z"/>
    <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z"/>
    <path fill="#34A853" d="M24 48c6.47 0 11.91-2.13 15.88-5.8l-7.27-5.64c-2.02 1.35-4.6 2.15-8.61 2.15-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 43.62 14.62 48 24 48Z"/>
  </svg>;
}

const styles: Record<string, React.CSSProperties> = {
  screen: { minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f7f7fb", fontFamily: "Arial, sans-serif" },
  card: { width: "100%", maxWidth: 440, background: "#fff", border: "1px solid #e8e8ef", borderRadius: 22, padding: "42px 36px", textAlign: "center", boxShadow: "0 18px 55px rgba(27, 24, 54, .08)" },
  mark: { width: 54, height: 54, display: "grid", placeItems: "center", margin: "0 auto 22px", borderRadius: 16, background: "#6654d9", color: "#fff", fontSize: 26, fontWeight: 800 },
  eyebrow: { margin: "0 0 12px", color: "#7567c9", fontSize: 10, fontWeight: 800, letterSpacing: 1.6 },
  heading: { margin: "0 0 12px", color: "#242238", fontSize: 27, letterSpacing: -.8 },
  muted: { color: "#77758a", fontSize: 14, lineHeight: 1.7, margin: "0 0 26px" },
  googleButton: { width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 12, padding: "14px 18px", background: "#fff", border: "1px solid #dedee8", borderRadius: 11, color: "#272536", fontWeight: 700, fontSize: 14, cursor: "pointer" },
  footnote: { color: "#9290a0", fontSize: 11, lineHeight: 1.6, margin: "20px 0 0" },
  error: { color: "#b42318", background: "#fff1f0", border: "1px solid #ffd8d5", borderRadius: 9, padding: 11, fontSize: 12, lineHeight: 1.5, margin: "0 0 16px" },
  sessionBar: { minHeight: 42, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 14, padding: "6px 24px", background: "#25213b", color: "#fff", fontSize: 12 },
  signOut: { background: "transparent", color: "#fff", border: "1px solid rgba(255,255,255,.35)", borderRadius: 7, padding: "6px 11px", cursor: "pointer", fontSize: 11, fontWeight: 700 },
};
