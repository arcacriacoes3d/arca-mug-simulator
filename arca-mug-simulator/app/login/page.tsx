"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) {
      setError(error.message);
    } else {
      setSent(true);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <form
        onSubmit={handleLogin}
        style={{
          background: "var(--panel)",
          border: "1px solid var(--line)",
          borderRadius: 14,
          padding: 32,
          width: "100%",
          maxWidth: 360,
        }}
      >
        <h1 style={{ fontSize: 20, marginBottom: 4 }}>Arca Mug Simulator</h1>
        <p style={{ fontSize: 13, color: "var(--cream-dim)", marginBottom: 20 }}>
          Acesso privado — entre com seu e-mail para receber um link de login.
        </p>

        {sent ? (
          <p style={{ fontSize: 13, color: "var(--glaze-light)" }}>
            Link enviado para {email}. Confira sua caixa de entrada.
          </p>
        ) : (
          <>
            <input
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid var(--line)",
                background: "var(--panel-2)",
                color: "var(--cream)",
                marginBottom: 12,
                fontSize: 14,
              }}
            />
            <button
              type="submit"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 8,
                border: "none",
                background: "var(--glaze)",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Enviar link de acesso
            </button>
            {error && (
              <p style={{ fontSize: 12, color: "#e08a6f", marginTop: 10 }}>{error}</p>
            )}
          </>
        )}
      </form>
    </main>
  );
}
