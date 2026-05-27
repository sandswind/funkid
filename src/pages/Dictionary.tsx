import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";

interface DictEntry {
  word: string;
  phonetic: string;
  phonics: string[];
  zh: string;
  example: string;
  image_path: string | null;
}

export default function Dictionary() {
  const [query, setQuery] = useState("");
  const [entry, setEntry] = useState<DictEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [addedAnim, setAddedAnim] = useState(false);
  const { vocab, addToVocab, fetchVocab, settings } = useAppStore();

  const lookup = async (word?: string) => {
    const w = (word ?? query).trim().toLowerCase();
    if (!w) return;
    setLoading(true);
    try {
      const result = await invoke<DictEntry>("dict_lookup", { word: w });
      setEntry(result);
    } catch (err) {
      console.error("Dict error:", err);
    } finally {
      setLoading(false);
    }
  };

  const speakWord = (text: string) => {
    invoke("tts_speak", { text, voice: settings?.tts_voice ?? "owl", speed: 0.9 });
  };

  const speakPhoneme = (ph: string) => {
    invoke("tts_speak", { text: ph, voice: settings?.tts_voice ?? "owl", speed: 0.6 });
  };

  const handleAdd = async () => {
    if (!entry) return;
    await addToVocab(entry.word);
    setAddedAnim(true);
    setTimeout(() => setAddedAnim(false), 1200);
  };

  const isInVocab = entry ? vocab.some((v) => v.word === entry.word) : false;

  return (
    <div className="page" style={{ padding: 32, display: "flex", gap: 24 }}>
      {/* Left: search + entry */}
      <div style={{ flex: 1 }}>
        <h2 style={{ fontSize: "1.8rem", fontWeight: 900, marginBottom: 24 }}>📖 魔法字典</h2>

        {/* Search bar */}
        <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && lookup()}
            placeholder="输入英文单词…"
            style={{
              flex: 1, padding: "14px 18px", borderRadius: 12, border: "1.5px solid var(--glass-border)",
              background: "var(--glass-bg)", color: "white", fontFamily: "var(--font-en)",
              fontSize: "1.1rem", outline: "none",
            }}
          />
          <button className="btn btn-primary" style={{ minWidth: 80 }} onClick={() => lookup()} disabled={loading}>
            {loading ? "⏳" : "🔍 查词"}
          </button>
        </div>

        {/* Entry card */}
        <AnimatePresence mode="wait">
          {entry && (
            <motion.div
              key={entry.word}
              className="glass"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={{ padding: 28 }}
            >
              {/* Word + phonetic */}
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
                <h3 style={{ fontSize: "2.2rem", fontWeight: 900 }}>{entry.word}</h3>
                <span style={{ fontSize: "1rem", opacity: 0.8 }}>{entry.phonetic}</span>
                <button className="btn btn-glass" style={{ padding: "6px 14px", minHeight: "auto" }} onClick={() => speakWord(entry.word)}>
                  🔊
                </button>
              </div>

              {/* Phonics breakdown */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
                {entry.phonics.map((ph, i) => (
                  <motion.button
                    key={i}
                    className="btn btn-glass"
                    style={{ fontSize: "1.1rem", padding: "6px 14px", minHeight: "auto", color: "var(--gold)" }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => speakPhoneme(ph)}
                    title={`点击发音: /${ph}/`}
                  >
                    /{ph}/
                  </motion.button>
                ))}
              </div>

              {/* Translation */}
              <p style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: 8 }}>🇨🇳 {entry.zh}</p>

              {/* Example */}
              <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 10, padding: "10px 16px", marginBottom: 16 }}>
                <p style={{ fontSize: "1rem", fontStyle: "italic", opacity: 0.9 }}>"{entry.example}"</p>
                <button className="btn btn-glass" style={{ marginTop: 8, padding: "4px 12px", fontSize: "0.85rem", minHeight: "auto" }} onClick={() => speakWord(entry.example)}>
                  🔊 朗读例句
                </button>
              </div>

              {/* Add to vocab */}
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button
                  className="btn btn-primary"
                  onClick={handleAdd}
                  disabled={isInVocab}
                  style={{ minWidth: 160 }}
                >
                  {isInVocab ? "✅ 已在生词本" : "🐉 加入生词本"}
                </button>
                <AnimatePresence>
                  {addedAnim && (
                    <motion.span
                      initial={{ x: 0, opacity: 1, scale: 1 }}
                      animate={{ x: 60, opacity: 0, scale: 0.5, y: -20 }}
                      exit={{}}
                      style={{ fontSize: "1.5rem" }}
                    >
                      🐉
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right: vocab book */}
      <div className="glass" style={{ width: 220, padding: 20, flexShrink: 0 }}>
        <h4 style={{ fontWeight: 800, marginBottom: 14 }}>🐉 我的生词本</h4>
        <div className="scroll-y" style={{ maxHeight: 480 }}>
          {vocab.length === 0 && <p style={{ opacity: 0.6, fontSize: "0.9rem" }}>还没有生词，快去查词吧！</p>}
          {vocab.map((v) => (
            <motion.div
              key={v.word}
              style={{ padding: "8px 10px", marginBottom: 6, background: "rgba(255,255,255,0.08)", borderRadius: 10, cursor: "pointer" }}
              whileHover={{ background: "rgba(255,255,255,0.16)" }}
              onClick={() => { setQuery(v.word); lookup(v.word); }}
            >
              <p style={{ fontWeight: 700 }}>{v.word}</p>
              {v.mastered && <span style={{ fontSize: "0.75rem", color: "var(--emerald)" }}>✓ 已掌握</span>}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
