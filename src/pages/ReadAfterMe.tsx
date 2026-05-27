import { useState, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";
import { StarRating } from "../components/StarRating";
import { Olie, OlieMood } from "../components/Olie";

interface AsrWord   { word: string; score: number; start_ms: number; end_ms: number; }
interface AsrResult { words: AsrWord[]; stars: number; avg_score: number; }

const SENTENCES = [
  "Hello, how are you?",
  "I like apples and oranges.",
  "The cat sat on the mat.",
  "She sells sea shells by the sea shore.",
  "Peter Piper picked a peck of pickled peppers.",
];

export default function ReadAfterMe() {
  const settings      = useAppStore((s) => s.settings);
  const fetchProgress = useAppStore((s) => s.fetchProgress);
  const addToVocab    = useAppStore((s) => s.addToVocab);

  const [sentence, setSentence]   = useState(SENTENCES[0]);
  const [recording, setRecording] = useState(false);
  const [result, setResult]       = useState<AsrResult | null>(null);
  const [olieMood, setOlieMood]   = useState<OlieMood>("idle");
  const [fireworks, setFireworks] = useState(false);

  const mediaRef  = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRef.current = mr; chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.start();
      setRecording(true); setOlieMood("listening"); setResult(null);
    } catch { alert("❌ 麦克风无权限！请在系统设置中允许访问。"); }
  };

  const stopRec = async () => {
    if (!mediaRef.current) return;
    setRecording(false);
    mediaRef.current.stop();
    mediaRef.current.onstop = async () => {
      const buf = await new Blob(chunksRef.current, { type: "audio/wav" }).arrayBuffer();
      const tmp = `/tmp/funeng_rec_${Date.now()}.wav`;
      try {
        const { writeFile } = await import("@tauri-apps/plugin-fs");
        await writeFile(tmp, new Uint8Array(buf));
        const r = await invoke<AsrResult>("asr_score", { audioPath: tmp });
        setResult(r); fetchProgress();
        if (r.stars === 3) { setOlieMood("cheer"); setFireworks(true); setTimeout(() => setFireworks(false), 2600); }
        else setOlieMood(r.stars === 2 ? "happy" : "idle");
      } catch (e) { console.error(e); setOlieMood("idle"); }
    };
  };

  const replay = (w: string) => invoke("tts_speak", { text: w, voice: settings?.tts_voice ?? "owl", speed: 0.75 });

  return (
    <div className="page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">🎤 AI 跟读</h2>
          <p className="page-subtitle">Read After Me</p>
        </div>
        <Olie mood={olieMood} size={56} />
      </div>

      <div className="page-content scroll-y" style={{ padding: "0 32px 32px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Sentence pills */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {SENTENCES.map((s, i) => (
            <button key={i}
              className={`btn btn-sm btn-pill ${sentence === s ? "btn-tonal active" : "btn-glass"}`}
              onClick={() => { setSentence(s); setResult(null); }}>
              {i + 1}
            </button>
          ))}
        </div>

        {/* Target sentence card */}
        <div className="glass" style={{ padding: "22px 24px", fontSize: "1.45rem", fontWeight: 700, lineHeight: 1.7, letterSpacing: "-0.01em" }}>
          {sentence}
        </div>

        {/* Action row */}
        <div style={{ display: "flex", gap: 12 }}>
          <button className="btn btn-glass btn-lg" style={{ flex: 1 }}
            onClick={() => invoke("tts_speak", { text: sentence, voice: settings?.tts_voice ?? "owl", speed: 0.8 })}>
            🔊 标准发音
          </button>

          <motion.button
            className={`btn btn-lg ${recording ? "btn-danger recording-pulse" : "btn-primary"}`}
            style={{ flex: 2, fontWeight: 800, fontSize: "1.1rem" }}
            onMouseDown={startRec} onMouseUp={stopRec}
            onTouchStart={startRec} onTouchEnd={stopRec}
            whileTap={{ scale: 0.96 }}
          >
            {recording ? "🔴 松开提交" : "🎤 按住跟读"}
          </motion.button>
        </div>

        {/* Recording indicator */}
        <AnimatePresence>
          {recording && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <motion.div
                style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--c-red)" }}
                animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                transition={{ duration: 0.9, repeat: Infinity }}
              />
              <span className="text-sm t-secondary font-600">正在录音，说完松开…</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Result card */}
        <AnimatePresence>
          {result && (
            <motion.div className="glass"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              style={{ padding: 24 }}>

              {/* Score header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <StarRating stars={result.stars} size={32} />
                <span style={{ fontWeight: 800, fontSize: "1.05rem" }}>
                  {result.stars === 3 ? "🎉 Perfect!" : result.stars === 2 ? "👏 Good job!" : "💪 再练一次！"}
                </span>
              </div>

              {/* Score bar */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span className="text-sm t-secondary">整体得分</span>
                  <span className="text-sm font-700" style={{ color: result.avg_score >= 0.85 ? "var(--c-green)" : result.avg_score >= 0.7 ? "var(--c-yellow)" : "var(--c-red)" }}>
                    {(result.avg_score * 100).toFixed(0)}%
                  </span>
                </div>
                <div style={{ height: 6, borderRadius: "var(--r-full)", background: "rgba(255,255,255,0.10)" }}>
                  <motion.div
                    style={{ height: "100%", borderRadius: "var(--r-full)",
                      background: result.avg_score >= 0.85 ? "var(--c-green)" : result.avg_score >= 0.7 ? "var(--c-yellow)" : "var(--c-red)" }}
                    initial={{ width: 0 }}
                    animate={{ width: `${result.avg_score * 100}%` }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                  />
                </div>
              </div>

              {/* Word tokens */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                {result.words.map((w, i) => (
                  <span key={i} className={`asr-word ${w.score >= 0.85 ? "asr-good" : "asr-bad"}`}
                    onClick={() => w.score < 0.85 && replay(w.word)}
                    title={w.score < 0.85 ? `点击重听 · ${(w.score*100).toFixed(0)}%` : "✓"}>
                    {w.word}
                  </span>
                ))}
              </div>

              {/* Weak word remediation chips */}
              {result.words.filter(w => w.score < 0.85).length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {result.words.filter(w => w.score < 0.85).map((w, i) => (
                    <div key={i} className="glass-sm glass" style={{ padding: "8px 14px", display: "flex", gap: 10, alignItems: "center" }}>
                      <span className="t-red font-700">{w.word}</span>
                      <span className="text-xs t-secondary">{(w.score*100).toFixed(0)}%</span>
                      <button className="btn btn-glass btn-sm" onClick={() => replay(w.word)}>🔊</button>
                      <button className="btn btn-tonal btn-sm" onClick={() => addToVocab(w.word)}>+ 生词</button>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Fireworks */}
      <AnimatePresence>
        {fireworks && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {["🎆","🎇","✨","🎉","🌟","🎊"].map((c, i) => (
              <motion.span key={i} style={{ position: "absolute", fontSize: 60 }}
                initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                animate={{ x: (i - 2.5) * 110, y: (i % 2 === 0 ? -1 : 1) * 120, scale: [0, 1.4, 0], opacity: [1, 1, 0] }}
                transition={{ delay: i * 0.1, duration: 1.4 }}>
                {c}
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
