"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Completing your Google sign-in…");

  useEffect(() => {
    let active = true;

    async function finishSignIn() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setMessage("Supabase is not configured. Please contact the administrator.");
        return;
      }

      // The browser client has detectSessionInUrl enabled. Supabase therefore
      // exchanges the PKCE code automatically during client initialization.
      // Do not exchange the same code manually here; that causes a second,
      // invalid exchange after the automatic one has already succeeded.
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        setMessage(`Session initialization failed: ${sessionError.message}`);
        return;
      }

      let user = sessionData.session?.user ?? null;
      if (!user) {
        const { data, error } = await supabase.auth.getUser();
        if (error) {
          setMessage(`Could not verify your Google account: ${error.message}`);
          return;
        }
        user = data.user;
      }

      if (!user) {
        setMessage("No active session was found after Google sign-in. Please try again.");
        return;
      }

      if (!user.email?.toLowerCase().endsWith("@gmail.com")) {
        await supabase.auth.signOut();
        setMessage("Only @gmail.com accounts are currently allowed. Please sign in with a Gmail account.");
        return;
      }

      if (active) router.replace("/");
    }

    void finishSignIn().catch((error: unknown) => {
      if (active) {
        const detail = error instanceof Error ? error.message : "Unknown callback error";
        setMessage(`Sign-in callback failed: ${detail}`);
      }
    });

    return () => { active = false; };
  }, [router]);

  const showReturn = message.startsWith("Only") || message.startsWith("Session") ||
    message.startsWith("Could not") || message.startsWith("No active") ||
    message.startsWith("Sign-in");

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f7f7fb", fontFamily: "Arial, sans-serif" }}>
      <section style={{ maxWidth: 420, padding: 36, borderRadius: 18, background: "#fff", textAlign: "center", border: "1px solid #e8e8ef" }}>
        <div style={{ width: 48, height: 48, margin: "0 auto 18px", display: "grid", placeItems: "center", borderRadius: 14, background: "#6654d9", color: "#fff", fontWeight: 800, fontSize: 24 }}>M</div>
        <h1 style={{ color: "#242238", fontSize: 22 }}>Google sign-in</h1>
        <p style={{ color: "#77758a", fontSize: 14, lineHeight: 1.6 }}>{message}</p>
        {showReturn ? <button onClick={() => router.replace("/")} style={{ marginTop: 12, padding: "11px 18px", border: 0, borderRadius: 9, background: "#6654d9", color: "#fff", cursor: "pointer" }}>Return to sign in</button> : null}
      </section>
    </main>
  );
}
