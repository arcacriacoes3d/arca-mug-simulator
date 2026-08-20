"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase, Project } from "@/lib/supabaseClient";
import MugViewer from "@/components/MugViewer";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");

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
        .eq("id", id)
        .single();

      if (error || !data) {
        router.replace("/");
        return;
      }

      setProject(data as Project);
      setName(data.name);

      if (data.artwork_path) {
        const { data: signed } = await supabase.storage
          .from("artworks")
          .createSignedUrl(data.artwork_path, 60 * 60);
        if (signed?.signedUrl) setArtworkUrl(signed.signedUrl);
      }

      setLoading(false);
    };
    load();
  }, [id, router]);

  const renameProject = async () => {
    if (!project) return;
    await supabase.from("projects").update({ name }).eq("id", project.id);
  };

  if (loading || !project) {
    return (
      <main style={{ padding: 32 }}>
        <p style={{ color: "var(--cream-dim)" }}>Carregando projeto…</p>
      </main>
    );
  }

  return (
    <main style={{ padding: 24, maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <a href="/" style={{ fontSize: 13, color: "var(--cream-dim)", textDecoration: "none" }}>
          ← Projetos
        </a>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={renameProject}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--cream)",
            fontSize: 18,
            fontWeight: 600,
            outline: "none",
          }}
        />
      </div>

      <div
        style={{
          height: 620,
          background: "var(--panel)",
          border: "1px solid var(--line)",
          borderRadius: 14,
          padding: 12,
        }}
      >
        <MugViewer projectId={project.id} projectName={project.name} initialArtworkUrl={artworkUrl} />
      </div>
    </main>
  );
}
