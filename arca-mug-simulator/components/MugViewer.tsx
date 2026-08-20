"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { supabase } from "@/lib/supabaseClient";

type Props = {
  projectId: string;
  projectName: string;
  initialArtworkUrl?: string | null;
};

export default function MugViewer({ projectId, projectName, initialArtworkUrl }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const mugGroupRef = useRef<THREE.Group | null>(null);
  const bodyMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const dragState = useRef({ dragging: false, lastX: 0, lastY: 0 });
  const autoRotateRef = useRef(false);
  const zoomRef = useRef(5.4);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const pendingFileRef = useRef<File | null>(null);

  const [hasArt, setHasArt] = useState(!!initialArtworkUrl);
  const [artName, setArtName] = useState(initialArtworkUrl ? "arte-salva" : "");
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(6);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0, 0.55, zoomRef.current);
    camera.lookAt(0, 0.15, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    scene.add(new THREE.AmbientLight(0xfff3e0, 0.55));

    const key = new THREE.DirectionalLight(0xfff6ea, 1.05);
    key.position.set(3, 4.5, 3.5);
    key.castShadow = true;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x9fd8e8, 0.35);
    fill.position.set(-4, 2, -2);
    scene.add(fill);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.4);
    rimLight.position.set(0, 3, -4);
    scene.add(rimLight);

    const mugGroup = new THREE.Group();
    mugGroup.position.y = 0.15;
    mugGroupRef.current = mugGroup;
    scene.add(mugGroup);

    const bodyGeo = new THREE.CylinderGeometry(1, 0.98, 2.3, 96, 1, true);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.04,
    });
    bodyMaterialRef.current = bodyMat;
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    mugGroup.add(body);

    const ceramicMat = new THREE.MeshStandardMaterial({
      color: 0xf5efe3,
      roughness: 0.35,
      metalness: 0.03,
    });

    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 20, 96), ceramicMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 1.15;
    rimMesh.castShadow = true;
    mugGroup.add(rimMesh);

    const bottomMesh = new THREE.Mesh(new THREE.CircleGeometry(0.98, 96), ceramicMat);
    bottomMesh.rotation.x = -Math.PI / 2;
    bottomMesh.position.y = -1.15;
    bottomMesh.receiveShadow = true;
    mugGroup.add(bottomMesh);

    const innerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.06, 96), ceramicMat);
    innerMesh.position.y = 1.12;
    mugGroup.add(innerMesh);

    const handleMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.11, 20, 48, Math.PI * 1.35),
      ceramicMat
    );
    handleMesh.rotation.z = Math.PI / 2 + (Math.PI - Math.PI * 1.35) / 2;
    handleMesh.rotation.y = Math.PI / 2;
    handleMesh.position.set(1.05, 0, 0);
    handleMesh.castShadow = true;
    mugGroup.add(handleMesh);

    const base = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 64),
      new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.95 })
    );
    base.rotation.x = -Math.PI / 2;
    base.position.y = -1.0;
    base.receiveShadow = true;
    scene.add(base);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.24, 1.3, 96),
      new THREE.MeshBasicMaterial({
        color: 0x4c7a73,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.995;
    scene.add(ring);

    // Load existing artwork, if any
    if (initialArtworkUrl) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      loader.load(initialArtworkUrl, (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        bodyMat.map = texture;
        bodyMat.needsUpdate = true;
      });
    }

    let raf: number;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (autoRotateRef.current) mugGroup.rotation.y += 0.012;
      camera.position.z = zoomRef.current;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    dragState.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
    autoRotateRef.current = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragState.current.dragging || !mugGroupRef.current) return;
    const dx = e.clientX - dragState.current.lastX;
    const dy = e.clientY - dragState.current.lastY;
    mugGroupRef.current.rotation.y += dx * 0.008;
    mugGroupRef.current.rotation.x = Math.max(
      -0.32,
      Math.min(0.32, mugGroupRef.current.rotation.x + dy * 0.005)
    );
    dragState.current.lastX = e.clientX;
    dragState.current.lastY = e.clientY;
  };
  const onPointerUp = () => {
    dragState.current.dragging = false;
  };
  const onWheel = (e: React.WheelEvent) => {
    zoomRef.current = Math.max(3.2, Math.min(8, zoomRef.current + e.deltaY * 0.003));
  };

  const setView = (angle: number) => {
    autoRotateRef.current = false;
    if (mugGroupRef.current) {
      mugGroupRef.current.rotation.y = angle;
      mugGroupRef.current.rotation.x = 0;
    }
  };
  const toggle360 = () => {
    autoRotateRef.current = !autoRotateRef.current;
  };

  const onUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    pendingFileRef.current = file;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const texture = new THREE.Texture(img);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.needsUpdate = true;
        if (bodyMaterialRef.current) {
          bodyMaterialRef.current.map = texture;
          bodyMaterialRef.current.needsUpdate = true;
        }
        setHasArt(true);
        setArtName(file.name);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const removeArt = () => {
    if (bodyMaterialRef.current) {
      bodyMaterialRef.current.map = null;
      bodyMaterialRef.current.needsUpdate = true;
    }
    pendingFileRef.current = null;
    setHasArt(false);
    setArtName("");
  };

  const exportPNG = () => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const url = renderer.domElement.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName || "arca-caneca"}.png`;
    a.click();
    setStatus("Imagem exportada.");
    setTimeout(() => setStatus(""), 2500);
  };

  const exportVideo = useCallback(() => {
    const renderer = rendererRef.current;
    const mugGroup = mugGroupRef.current;
    if (!renderer || !mugGroup || isRecording) return;

    autoRotateRef.current = false;
    mugGroup.rotation.set(0, 0, 0);

    const stream = (renderer.domElement as HTMLCanvasElement).captureStream(30);
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp9" });
    } catch {
      recorder = new MediaRecorder(stream);
    }
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${projectName || "arca-caneca"}-360.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setIsRecording(false);
      setStatus("Vídeo exportado.");
      setTimeout(() => setStatus(""), 2500);
    };

    recorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);
    setStatus("Gravando rotação de 360°…");

    const totalMs = duration * 1000;
    const start = performance.now();
    const spin = () => {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / totalMs, 1);
      mugGroup.rotation.y = t * Math.PI * 2;
      if (t < 1 && recorderRef.current === recorder && recorder.state === "recording") {
        requestAnimationFrame(spin);
      } else if (recorder.state === "recording") {
        recorder.stop();
      }
    };
    requestAnimationFrame(spin);
  }, [duration, isRecording, projectName]);

  const stopVideo = () => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
  };

  const saveProject = async () => {
    setSaving(true);
    setStatus("Salvando…");
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setStatus("Sessão expirada — faça login novamente.");
        return;
      }

      let artworkPath: string | undefined;
      if (pendingFileRef.current) {
        const file = pendingFileRef.current;
        const path = `${session.user.id}/${projectId}/${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from("artworks")
          .upload(path, file, { upsert: true });
        if (uploadError) throw uploadError;
        artworkPath = path;
      }

      const { error: updateError } = await supabase
        .from("projects")
        .update({
          ...(artworkPath ? { artwork_path: artworkPath } : {}),
        })
        .eq("id", projectId);
      if (updateError) throw updateError;

      setStatus("Projeto salvo.");
    } catch (err) {
      console.error(err);
      setStatus("Não foi possível salvar. Verifique o bucket 'artworks' no Supabase.");
    } finally {
      setSaving(false);
      setTimeout(() => setStatus(""), 3000);
    }
  };

  return (
    <div className="mug-viewer">
      <style>{`
        .mug-viewer { display: flex; flex-direction: column; height: 100%; }
        .mv-canvas {
          flex: 1;
          min-height: 380px;
          background: radial-gradient(ellipse at 50% 35%, #35302a 0%, #1c1a17 75%);
          cursor: grab;
          touch-action: none;
          border-radius: 10px;
        }
        .mv-canvas:active { cursor: grabbing; }
        .mv-status { font-size: 11px; color: var(--glaze-light); text-align: center; padding: 8px 0 0; min-height: 14px; }
        .mv-transport { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; flex-wrap: wrap; }
        .mv-btn { background: var(--panel-2); border: 1px solid var(--line); color: var(--cream); padding: 7px 13px; border-radius: 999px; font-size: 12px; cursor: pointer; }
        .mv-btn:hover { border-color: var(--glaze-light); color: var(--glaze-light); }
        .mv-btn.active { background: var(--glaze); border-color: var(--glaze); color: #fff; }
        .mv-exportbar { display: flex; gap: 10px; padding: 6px 0 14px; justify-content: center; flex-wrap: wrap; }
        .mv-export-btn { display: flex; align-items: center; gap: 7px; padding: 10px 18px; border-radius: 9px; border: none; font-size: 13px; font-weight: 600; cursor: pointer; }
        .mv-export-btn.png { background: var(--panel-2); color: var(--cream); border: 1px solid var(--line); }
        .mv-export-btn.video { background: var(--ochre); color: #1c1a17; }
        .mv-export-btn.video.recording { background: #b5462f; color: #fff; }
        .mv-export-btn.save { background: var(--glaze); color: #fff; }
      `}</style>

      <div
        ref={mountRef}
        className="mv-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
      />
      <div className="mv-status">{status}</div>

      <div className="mv-transport">
        <button className="mv-btn" onClick={() => setView(0)}>Frente</button>
        <button className="mv-btn" onClick={() => setView(Math.PI)}>Trás</button>
        <button className="mv-btn" onClick={() => setView(Math.PI / 2)}>Esquerda</button>
        <button className="mv-btn" onClick={() => setView(-Math.PI / 2)}>Direita</button>
        <button className={`mv-btn ${autoRotateRef.current ? "active" : ""}`} onClick={toggle360}>
          360°
        </button>
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 10, paddingBottom: 8 }}>
        {!hasArt ? (
          <label className="mv-btn" style={{ cursor: "pointer" }}>
            <input type="file" accept="image/*" onChange={onUpload} style={{ display: "none" }} />
            Enviar arte (PNG/JPG)
          </label>
        ) : (
          <span className="mv-btn">
            {artName}{" "}
            <button
              onClick={removeArt}
              style={{ background: "none", border: "none", color: "var(--cream-dim)", cursor: "pointer" }}
            >
              ✕
            </button>
          </span>
        )}
        <select
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          disabled={isRecording}
          className="mv-btn"
        >
          <option value={5}>5s</option>
          <option value={6}>6s</option>
          <option value={8}>8s</option>
          <option value={10}>10s</option>
        </select>
      </div>

      <div className="mv-exportbar">
        <button className="mv-export-btn png" onClick={exportPNG}>
          Exportar imagem
        </button>
        {!isRecording ? (
          <button className="mv-export-btn video" onClick={exportVideo}>
            Gerar vídeo 360°
          </button>
        ) : (
          <button className="mv-export-btn video recording" onClick={stopVideo}>
            Parar gravação
          </button>
        )}
        <button className="mv-export-btn save" onClick={saveProject} disabled={saving}>
          {saving ? "Salvando…" : "Salvar projeto"}
        </button>
      </div>
    </div>
  );
}
