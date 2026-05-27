import { useState, useCallback, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion } from "framer-motion";
import { useWordTick } from "../hooks/useTauriEvents";
import { useAppStore } from "../store/useAppStore";
import { KaraokeText } from "../components/KaraokeText";
import { Olie } from "../components/Olie";

const SAMPLE_SENTENCES = [
  "The quick brown fox jumps over the lazy dog.",
  "Hello! My name is Olie. I am a friendly owl.",
  "I like to read books and learn new English words.",
  "The sun is shining and the sky is very blue today.",
  "Can you see the big red apple on the table?",
];

const VOICES = [
  { id: "owl",   label: "🦉 奥利" },
  { id: "bear",  label: "🐻 小熊" },
  { id: "robot", label: "🤖 机器人" },
  { id: "girl",  label: "👧 小女孩" },
];

const SPEEDS = [
  { value: 0.7, label: "🐢 慢速" },
  { value: 1.0, label: "🐇 正常" },
  { value: 1.2, label: "🚀 快速" },
];

interface TtsSpeakResult {
  audio_path: string;
  word_timestamps: { word: string; start_ms: number; end_ms: number }[];
}

export default function ReadAloud() {
  const settings = useAppStore((s) => s.settings);
  const addToVocab = useAppStore((s) => s.addToVocab);

  const [text, setText] = useState(SAMPLE_SENTENCES[0]);
  const [voice, setVoice] = useState(settings?.tts_voice ?? "owl");
  const [speed, setSpeed] = useState(settings?.tts_speed ?? 1.0);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [dictWord, setDictWord] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Listen for word tick events from Rust (authoritative karaoke clock)
  useWordTick(
    useCallback(({ word_index }) => {
      setActiveIdx(word_index);
    }, [])
  );

  const speak = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setActiveIdx(-1);
    try {
      const result = await invoke<TtsSpeakResult>("tts_speak", { text, voice, speed });
      // Play the audio file
      if (audioRef.current) audioRef.current.pause();
      const audio = new Audio(`file://${result.audio_path}`);
      audioRef.current = audio;
      audio.play().catch((e) => console.warn("Audio play error:", e));
    } catch (err) {
      console.error("TTS error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleWordClick = (word: string) => {
    setDictWord(word.replace(/[^a-zA-Z']/g, ""));
  };

  const words = text.split(/\s+/);

  return (
    <div className="page" style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ fontSize: "1.8rem", fontWeight: 900 }}>🔊 智能朗读</h2>
        <Olie mood={isLoading ? "happy" : "idle"} size={52} />
      </div>

      {/* Voice selector */}
      <div className="glass" style={{ padding: 16, marginBottom: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
        {VOICES.map((v) => (
          <button
            key={v.id}
            className={`btn ${voice === v.id ? "btn-primary" : "btn-glass"}`}
            onClick={() => setVoice(v.id)}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Speed selector */}
      <div className="glass" style={{ padding: 16, marginBottom: 16, display: "flex", gap: 10 }}>
        {SPEEDS.map((s) => (
          <button
            key={s.value}
            className={`btn ${speed === s.value ? "btn-primary" : "btn-glass"}`}
            onClick={() => setSpeed(s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Sample sentences */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {SAMPLE_SENTENCES.map((s, i) => (
          <button
            key={i}
            className="btn btn-glass"
            style={{ fontSize: "0.75rem", padding: "6px 12px" }}
            onClick={() => setText(s)}
          >
            例句 {i + 1}
          </button>
        ))}
      </div>

      {/* Text area */}
      <div className="glass" style={{ padding: 20, marginBottom: 20 }}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          style={{
            width: "100%", background: "transparent", border: "none", outline: "none",
            color: "white", fontFamily: "var(--font-en)", fontSize: "1.1rem",
            resize: "vertical",
          }}
          placeholder="输入或粘贴英文课文..."
        />
      </div>

      {/* Karaoke display */}
      <div className="glass" style={{ padding: 24, marginBottom: 24, minHeight: 80 }}>
        <KaraokeText words={words} activeIndex={activeIdx} onWordClick={handleWordClick} />
      </div>

      {/* Speak button */}
      <button className="btn btn-primary btn-large" onClick={speak} disabled={isLoading}>
        {isLoading ? "⏳ 正在生成..." : "🔊 开始朗读"}
      </button>

      {/* Inline dict popup */}
      {dictWord && (
        <motion.div
          className="glass"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ position: "fixed", bottom: 40, right: 40, padding: 24, width: 280, zIndex: 100 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
            <h4 style={{ fontWeight: 900, fontSize: "1.2rem" }}>{dictWord}</h4>
            <button className="btn btn-glass" style={{ padding: "4px 10px", minHeight: "auto" }} onClick={() => setDictWord(null)}>✕</button>
          </div>
          <p style={{ opacity: 0.75 }}>点击「魔法字典」查看完整释义 📖</p>
          <button
            className="btn btn-primary"
            style={{ marginTop: 12, width: "100%" }}
            onClick={() => { addToVocab(dictWord); setDictWord(null); }}
          >
            🐉 加入生词本
          </button>
        </motion.div>
      )}
    </div>
  );
}
