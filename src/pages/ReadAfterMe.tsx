import { useState, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";
import { StarRating } from "../components/StarRating";
import { Olie, OlieMood } from "../components/Olie";

interface AsrWord { word: string; score: number; start_ms: number; end_ms: number; }
interface AsrResult { words: AsrWord[]; stars: number; avg_score: number; }

const PRACTICE_SENTENCES = [
  "Hello, how are you?",
  "I like apples and oranges.",
  "The cat sat on the mat.",
  "She sells sea shells by the sea shore.",
  "Peter Piper picked a peck of pickled peppers.",
];

export default function ReadAfterMe() {
  const settings = useAppStore((s) => s.settings);
  const fetchProgress = useAppStore((s) => s.fetchProgress);
  const addToVocab = useAppStore((s) => s.addToVocab);

  const [sentence, setSentence] = useState(PRACTICE_SENTENCES[0]);
  const [recording, setRecording] = useState(false);
  const [result, setResult] = useState<AsrResult | null>(null);
  const [olieMood, setOlieMood] = useState<OlieMood>("idle");
  const [showFireworks, setShowFireworks] = useState(false);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.start();
      setRecording(true);
      setOlieMood("listening");
      setResult(null);
    } catch (err) {
      alert("❌ 麦克风无权限！请在系统设置中允许麦克风访问。");
    }
  };

  const stopRecording = async () => {
    if (!mediaRef.current) return;
    setRecording(false);
    mediaRef.current.stop();
    mediaRef.current.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: "audio/wav" });
      // Save blob to temp file via Tauri FS, then call asr_score
      // For the scaffold we derive a temp path and convert
      const arrayBuffer = await blob.arrayBuffer();
      const tmpPath = `/tmp/funeng_rec_${Date.now()}.wav`;

      try {
        // Write via Tauri fs plugin
        const { writeFile } = await import("@tauri-apps/plugin-fs");
        await writeFile(tmpPath, new Uint8Array(arrayBuffer));

        const asrResult = await invoke<AsrResult>("asr_score", { audioPath: tmpPath });
        setResult(asrResult);
        fetchProgress();

        if (asrResult.stars === 3) { setOlieMood("cheer"); setShowFireworks(true); setTimeout(() => setShowFireworks(false), 2500); }
        else if (asrResult.stars === 2) { setOlieMood("happy"); }
        else { setOlieMood("idle"); }
      } catch (err) {
        console.error("ASR error:", err);
        setOlieMood("idle");
      }
    };
  };

  const replayWord = async (word: string) => {
    const voice = settings?.tts_voice ?? "owl";
    const speed = 0.7; // slow for correction
    await invoke("tts_speak", { text: word, voice, speed });
  };

  return (
    <div className="page" style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ fontSize: "1.8rem", fontWeight: 900 }}>🎤 AI 语音跟读</h2>
        <Olie mood={olieMood} size={60} />
      </div>

      {/* Sentence selector */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {PRACTICE_SENTENCES.map((s, i) => (
          <button
            key={i}
            className={`btn ${sentence === s ? "btn-primary" : "btn-glass"}`}
            style={{ fontSize: "0.8rem", padding: "6px 14px" }}
            onClick={() => { setSentence(s); setResult(null); }}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {/* Target sentence */}
      <div className="glass" style={{ padding: 24, marginBottom: 24, fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.8 }}>
        {sentence}
      </div>

      {/* Replay standard + record controls */}
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <button
          className="btn btn-glass btn-large"
          onClick={() => invoke("tts_speak", { text: sentence, voice: settings?.tts_voice ?? "owl", speed: 0.8 })}
        >
          🔊 听标准发音
        </button>
        <button
          className={`btn btn-large ${recording ? "btn-danger" : "btn-primary"}`}
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
          disabled={false}
        >
          {recording ? "🔴 松开提交" : "🎤 按住跟读"}
        </button>
      </div>

      {/* Recording pulse */}
      <AnimatePresence>
        {recording && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}
          >
            <motion.div
              style={{ width: 16, height: 16, borderRadius: "50%", background: "var(--coral)" }}
              animate={{ scale: [1, 1.4, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            />
            <span style={{ fontWeight: 700 }}>正在录音…</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.div
            className="glass"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ padding: 24 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <StarRating stars={result.stars} size={36} />
              <span style={{ fontWeight: 700, fontSize: "1.1rem" }}>
                {result.stars === 3 ? "🎉 Perfect!" : result.stars === 2 ? "👏 Good job!" : "💪 再练一次!"}
              </span>
            </div>
            <p style={{ marginBottom: 12, opacity: 0.75, fontSize: "0.9rem" }}>
              平均得分: {(result.avg_score * 100).toFixed(0)}% （绿色=发音准确，红色=需要练习）
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {result.words.map((w, i) => (
                <span
                  key={i}
                  className={w.score >= 0.85 ? "asr-good" : "asr-bad"}
                  style={{ fontSize: "1.2rem" }}
                  onClick={() => w.score < 0.85 && replayWord(w.word)}
                  title={w.score < 0.85 ? `点击重听: ${w.word} (${(w.score*100).toFixed(0)}%)` : `${w.word} ✓`}
                >
                  {w.word}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
              {result.words.filter(w => w.score < 0.85).map((w, i) => (
                <div key={i} className="glass" style={{ padding: "8px 14px", fontSize: "0.85rem" }}>
                  <span style={{ color: "var(--coral)", fontWeight: 700 }}>{w.word}</span>
                  <br />
                  <span style={{ opacity: 0.75 }}>得分 {(w.score * 100).toFixed(0)}%</span>
                  <button
                    className="btn btn-glass"
                    style={{ marginTop: 4, padding: "4px 8px", fontSize: "0.8rem", minHeight: "auto" }}
                    onClick={() => replayWord(w.word)}
                  >
                    🔊 再听
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ marginTop: 4, padding: "4px 8px", fontSize: "0.8rem", minHeight: "auto" }}
                    onClick={() => addToVocab(w.word)}
                  >
                    + 生词本
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fireworks */}
      <AnimatePresence>
        {showFireworks && (
          <motion.div
            style={{ position: "fixed", inset: 0, pointerEvents: "none", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 80, zIndex: 200 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {"🎆🎇✨🎉🌟".split("").map((c, i) => (
              <motion.span
                key={i}
                initial={{ y: 0, x: 0, scale: 0 }}
                animate={{ y: (i - 2) * 80, x: (i - 2) * 60, scale: [0, 1.5, 0] }}
                transition={{ delay: i * 0.1, duration: 1.5 }}
              >
                {c}
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
