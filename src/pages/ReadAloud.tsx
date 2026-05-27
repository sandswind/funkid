import { useState, useCallback, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";
import { useWordTick } from "../hooks/useTauriEvents";
import { useAppStore } from "../store/useAppStore";
import { KaraokeText } from "../components/KaraokeText";
import { Olie } from "../components/Olie";

const SAMPLES = [
  "The quick brown fox jumps over the lazy dog.",
  "Hello! My name is Olie. I am a friendly owl.",
  "I like to read books and learn new English words.",
  "The sun is shining and the sky is very blue today.",
  "Can you see the big red apple on the table?",
];

const VOICES = [
  { id: "owl",   label: "🦉 Olie" },
  { id: "bear",  label: "🐻 Bear" },
  { id: "robot", label: "🤖 Robot" },
  { id: "girl",  label: "👧 Jenny" },
];

const SPEEDS = [
  { value: 0.7, label: "🐢 Slow" },
  { value: 1.0, label: "🐇 Normal" },
  { value: 1.2, label: "🚀 Fast" },
];

interface TtsResult {
  audio_path: string;
  word_timestamps: { word: string; start_ms: number; end_ms: number }[];
}

export default function ReadAloud() {
  const settings   = useAppStore((s) => s.settings);
  const addToVocab = useAppStore((s) => s.addToVocab);

  const [text, setText]       = useState(SAMPLES[0]);
  const [voice, setVoice]     = useState(settings?.tts_voice ?? "owl");
  const [speed, setSpeed]     = useState(settings?.tts_speed ?? 1.0);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [dictWord, setDictWord]   = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useWordTick(useCallback(({ word_index }) => setActiveIdx(word_index), []));

  const speak = async () => {
    if (loading) return;
    setLoading(true); setActiveIdx(-1);
    try {
      const r = await invoke<TtsResult>("tts_speak", { text, voice, speed });
      audioRef.current?.pause();
      const a = new Audio(`file://${r.audio_path}`);
      audioRef.current = a;
      a.play().catch(console.warn);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const words = text.split(/\s+/);

  return (
    <div className="page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">🔊 智能朗读</h2>
          <p className="page-subtitle">Read Aloud</p>
        </div>
        <Olie mood={loading ? "happy" : "idle"} size={52} />
      </div>

      <div className="page-content scroll-y" style={{ padding: "0 32px 32px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Voice selector */}
        <div>
          <p className="text-sm t-secondary font-600" style={{ marginBottom: 8 }}>角色声音</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {VOICES.map((v) => (
              <button key={v.id}
                className={`btn btn-sm ${voice === v.id ? "btn-tonal active" : "btn-glass"}`}
                onClick={() => setVoice(v.id)}>
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Speed selector */}
        <div>
          <p className="text-sm t-secondary font-600" style={{ marginBottom: 8 }}>朗读速度</p>
          <div className="segment">
            {SPEEDS.map((s) => (
              <button key={s.value}
                className={`segment-item${speed === s.value ? " active" : ""}`}
                onClick={() => setSpeed(s.value)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sample picker */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {SAMPLES.map((s, i) => (
            <button key={i} className="btn btn-glass btn-sm btn-pill"
              onClick={() => setText(s)}>
              例句 {i + 1}
            </button>
          ))}
        </div>

        {/* Text input */}
        <div className="glass" style={{ padding: 4 }}>
          <textarea className="textarea" rows={3}
            value={text} onChange={(e) => setText(e.target.value)}
            placeholder="输入或粘贴英文课文…" />
        </div>

        {/* Karaoke display */}
        <div className="glass" style={{ padding: "20px 24px", minHeight: 72 }}>
          <KaraokeText words={words} activeIndex={activeIdx}
            onWordClick={(w) => setDictWord(w.replace(/[^a-zA-Z']/g, ""))} />
        </div>

        {/* Speak CTA */}
        <motion.button
          className="btn btn-primary btn-lg w-full"
          onClick={speak} disabled={loading}
          whileTap={{ scale: 0.97 }}
        >
          {loading ? "⏳ 正在生成语音…" : "🔊 开始朗读"}
        </motion.button>
      </div>

      {/* Inline word popup */}
      <AnimatePresence>
        {dictWord && (
          <motion.div className="glass glass-strong"
            initial={{ opacity: 0, y: 14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0,  scale: 1 }}
            exit={{    opacity: 0, y: 14, scale: 0.95 }}
            style={{ position: "fixed", bottom: 90, right: 28, width: 260, padding: 20, zIndex: 200 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <span style={{ fontWeight: 900, fontSize: "1.3rem" }}>{dictWord}</span>
              <button className="btn btn-glass btn-sm btn-icon" onClick={() => setDictWord(null)}>✕</button>
            </div>
            <p className="t-secondary text-sm" style={{ marginBottom: 12 }}>点击「字典」查看完整释义 📖</p>
            <button className="btn btn-primary btn-sm w-full"
              onClick={() => { addToVocab(dictWord); setDictWord(null); }}>
              🐉 加入生词本
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
