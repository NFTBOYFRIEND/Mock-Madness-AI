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

      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setMessage("We could not complete sign-in. Please return and try again.");
          return;
        }
      }

      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        setMessage("Your sign-in could not be verified. Please try again.");
        return;
      }

      if (!data.user.email?.toLowerCase().endsWith("@gmail.com")) {
        await supabase.auth.signOut();
        setMessage("Only @gmail.com accounts are currently allowed. Please sign in with a Gmail account.");
        return;
      }

      if (active) router.replace("/");
    }

    void finishSignIn();
    return () => { active = false; };
  }, [router]);

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f7f7fb", fontFamily: "Arial, sans-serif" }}>
      <section style={{ maxWidth: 420, padding: 36, borderRadius: 18, background: "#fff", textAlign: "center", border: "1px solid #e8e8ef" }}>
        <div style={{ width: 48, height: 48, margin: "0 auto 18px", display: "grid", placeItems: "center", borderRadius: 14, background: "#6654d9", color: "#fff", fontWeight: 800, fontSize: 24 }}>M</div>
        <h1 style={{ color: "#242238", fontSize: 22 }}>Google sign-in</h1>
        <p style={{ color: "#77758a", fontSize: 14, lineHeight: 1.6 }}>{message}</p>
        {message.startsWith("Only") || message.startsWith("We could") || message.startsWith("Your sign-in") ? <button onClick={() => router.replace("/")} style={{ marginTop: 12, padding: "11px 18px", border: 0, borderRadius: 9, background: "#6654d9", color: "#fff", cursor: "pointer" }}>Return to sign in</button> : null}
      </section>
    </main>
  );
}
