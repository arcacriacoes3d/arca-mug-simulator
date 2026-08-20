"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, Project } from "@/lib/supabaseClient";

export default function DashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const load = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("updated_at", { ascending: false });

      if (!error && data) setProjects(data as Project[]);
      setLoading(false);
    };
    load();
  }, [router]);

  const createProject = async () => {
    setCreating(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      router.replace("/login");
      return;
    }

    const { data, error } = await supabase
      .from("projects")
      .insert({ user_id: session.user.id, name: "Nova caneca" })
      .select()
      .single();

    setCreating(false);
    if (!error && data) {
      router.push(`/project/${data.id}`);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <main style={{ padding: 32, maxWidth: 960, margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 28,
        }}
      >
        <div>
          <h1 style={{ fontSize: 22, margin: 0 }}>Arca Mug Simulator</h1>
          <p style={{ fontSize: 13, color: "var(--cream-dim)", margin: "4px 0 0" }}>
            Seus projetos privados
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={createProject}
            disabled={creating}
            style={{
              padding: "9px 16px",
              borderRadius: 8,
              border: "none",
              background: "var(--glaze)",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {creating ? "Criando…" : "+ Novo projeto"}
          </button>
          <button
            onClick={signOut}
            style={{
              padding: "9px 16px",
              borderRadius: 8,
              border: "1px solid var(--line)",
              background: "transparent",
              color: "var(--cream-dim)",
              cursor: "pointer",
            }}
          >
            Sair
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ color: "var(--cream-dim)" }}>Carregando…</p>
      ) : projects.length === 0 ? (
        <p style={{ color: "var(--cream-dim)" }}>
          Nenhum projeto ainda. Clique em "+ Novo projeto" para começar.
        </p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
            gap: 16,
          }}
        >
          {projects.map((p) => (
            <a
              key={p.id}
              href={`/project/${p.id}`}
              style={{
                display: "block",
                padding: 18,
                borderRadius: 12,
                border: "1px solid var(--line)",
                background: "var(--panel)",
                textDecoration: "none",
                color: "var(--cream)",
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</div>
              <div style={{ fontSize: 11, color: "var(--cream-dim)", marginTop: 6 }}>
                {p.mug_model}
              </div>
            </a>
          ))}
        </div>
      )}
    </main>
  );
}
