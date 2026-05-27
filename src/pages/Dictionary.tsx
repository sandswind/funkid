import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";

interface DictEntry {
  word: string; phonetic: string; phonics: string[];
  zh: string; example: string; image_path: string | null;
}

export default function Dictionary() {
  const { vocab, addToVocab, settings } = useAppStore();
  const [query, setQuery]     = useState("");
  const [entry, setEntry]     = useState<DictEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [addAnim, setAddAnim] = useState(false);

  const lookup = async (w?: string) => {
    const word = (w ?? query).trim().toLowerCase();
    if (!word) return;
    setLoading(true);
    try { setEntry(await invoke<DictEntry>("dict_lookup", { word })); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const speak = (t: string, spd = 0.9) =>
    invoke("tts_speak", { text: t, voice: settings?.tts_voice ?? "owl", speed: spd });

  const handleAdd = async () => {
    if (!entry) return;
    await addToVocab(entry.word);
    setAddAnim(true); setTimeout(() => setAddAnim(false), 1200);
  };

  const inVocab = entry ? vocab.some((v) => v.word === entry.word) : false;

  return (
    <div className="page" style={{ flexDirection: "row" }}>

      {/* ── Main panel ── */}
      <div className="page" style={{ flex: 1 }}>
        <div className="page-header">
          <div>
            <h2 className="page-title">📖 魔法字典</h2>
            <p className="page-subtitle">Magic Dictionary</p>
          </div>
        </div>

        <div className="page-content scroll-y" style={{ padding: "0 28px 32px", display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Search bar */}
          <div style={{ display: "flex", gap: 10 }}>
            <input className="input" style={{ flex: 1, borderRadius: "var(--r-xl)" }}
              value={query} onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && lookup()}
              placeholder="🔍  输入英文单词…"
            />
            <button className="btn btn-primary" style={{ borderRadius: "var(--r-xl)", minWidth: 80 }}
              onClick={() => lookup()} disabled={loading}>
              {loading ? "⏳" : "查词"}
            </button>
          </div>

          {/* Entry card */}
          <AnimatePresence mode="wait">
            {entry && (
              <motion.div key={entry.word} className="glass"
                initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                style={{ padding: 26 }}>

                {/* Word row */}
                <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginBottom: 14, flexWrap: "wrap" }}>
                  <h3 style={{ fontSize: "2rem", fontWeight: 900, letterSpacing: "-0.03em", fontFamily: "var(--font-display)" }}>
                    {entry.word}
                  </h3>
                  <span className="t-secondary" style={{ fontFamily: "var(--font-mono)", fontSize: "0.95rem" }}>
                    {entry.phonetic}
                  </span>
                  <button className="btn btn-glass btn-sm btn-icon" onClick={() => speak(entry.word)}>🔊</button>
                </div>

                {/* Phonics chips */}
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
                  <span className="text-xs t-secondary font-600" style={{ alignSelf: "center", marginRight: 4 }}>自然拼读</span>
                  {entry.phonics.map((ph, i) => (
                    <motion.button key={i} whileTap={{ scale: 0.88 }}
                      className="btn btn-tonal btn-sm btn-pill"
                      style={{ fontFamily: "var(--font-mono)", fontSize: "0.88rem" }}
                      onClick={() => speak(ph, 0.5)}>
                      /{ph}/
                    </motion.button>
                  ))}
                </div>

                {/* Translation */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16,
                  padding: "12px 16px", borderRadius: "var(--r-md)", background: "rgba(255,255,255,0.05)" }}>
                  <span style={{ fontSize: "1.1rem" }}>🇨🇳</span>
                  <span style={{ fontSize: "1.15rem", fontWeight: 700 }}>{entry.zh}</span>
                </div>

                {/* Example */}
                <div style={{ marginBottom: 20, padding: "12px 16px", borderRadius: "var(--r-md)",
                  background: "rgba(79,142,247,0.10)", borderLeft: "3px solid var(--c-accent)" }}>
                  <p style={{ fontStyle: "italic", fontSize: "0.95rem", color: "var(--t-secondary)", marginBottom: 8 }}>
                    "{entry.example}"
                  </p>
                  <button className="btn btn-glass btn-sm" onClick={() => speak(entry.example)}>
                    🔊 朗读例句
                  </button>
                </div>

                {/* Add to vocab */}
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <button className="btn btn-primary" onClick={handleAdd} disabled={inVocab} style={{ minWidth: 150 }}>
                    {inVocab ? "✅ 已加入" : "🐉 加入生词本"}
                  </button>
                  <AnimatePresence>
                    {addAnim && (
                      <motion.span initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                        animate={{ x: 80, y: -30, opacity: 0, scale: 0.4 }} exit={{}}
                        style={{ fontSize: "1.6rem", position: "absolute" }}>🐉
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Empty state */}
          {!entry && !loading && (
            <div className="center" style={{ flex: 1, flexDirection: "column", gap: 12, opacity: 0.5, paddingTop: 40 }}>
              <span style={{ fontSize: 56 }}>📖</span>
              <p className="t-secondary text-sm">搜索一个英文单词开始吧</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Vocab sidebar ── */}
      <div style={{ width: 210, flexShrink: 0, borderLeft: "1px solid var(--glass-stroke)",
        background: "rgba(255,255,255,0.03)", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "20px 16px 10px" }}>
          <p style={{ fontWeight: 800, fontSize: "0.9rem" }}>🐉 我的生词本</p>
          <p className="text-xs t-secondary" style={{ marginTop: 3 }}>{vocab.length} 个单词</p>
        </div>
        <div className="scroll-y" style={{ flex: 1, padding: "0 10px 16px" }}>
          {vocab.length === 0 && (
            <p className="text-xs t-tertiary" style={{ padding: "8px 6px" }}>还没有生词，快去查词吧！</p>
          )}
          {vocab.map((v) => (
            <motion.div key={v.word}
              whileHover={{ background: "rgba(255,255,255,0.07)" }}
              style={{ padding: "9px 10px", borderRadius: "var(--r-md)", cursor: "pointer", marginBottom: 2 }}
              onClick={() => { setQuery(v.word); lookup(v.word); }}>
              <p style={{ fontWeight: 700, fontSize: "0.9rem" }}>{v.word}</p>
              {v.mastered && <span className="text-xs t-green">✓ 已掌握</span>}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
