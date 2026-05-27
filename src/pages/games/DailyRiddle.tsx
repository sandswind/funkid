import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";

interface Props { onExit: () => void; }

// Embedded fallback riddles (real data comes from assets/riddles/riddles.json)
const FALLBACK_RIDDLES = [
  {
    id: 1,
    text: "I am round and red. I grow on a tree. I am sweet and good to eat. What am I?",
    options: ["banana", "apple", "orange", "grape"],
    answer_idx: 1,
    hint_words: { sweet: "甜的", tree: "树", round: "圆的" },
  },
  {
    id: 2,
    text: "I have four legs but cannot walk. You sit on me every day. What am I?",
    options: ["table", "dog", "chair", "bed"],
    answer_idx: 2,
    hint_words: { legs: "腿", sit: "坐", four: "四个" },
  },
  {
    id: 3,
    text: "I am yellow and bright. I shine in the sky during the day. What am I?",
    options: ["moon", "star", "sun", "cloud"],
    answer_idx: 2,
    hint_words: { yellow: "黄色的", bright: "明亮的", sky: "天空" },
  },
];

interface Riddle {
  id: number;
  text: string;
  options: string[];
  answer_idx: number;
  hint_words: Record<string, string>;
}

export default function DailyRiddle({ onExit }: Props) {
  const [riddle, setRiddle] = useState<Riddle | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [rewarded, setRewarded]   = useState(false);

  useEffect(() => {
    // Pick today's riddle by day-of-year index
    const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
    const r = FALLBACK_RIDDLES[dayOfYear % FALLBACK_RIDDLES.length];
    setRiddle(r);
  }, []);

  const choose = async (idx: number) => {
    if (selected !== null || !riddle) return;
    setSelected(idx);
    if (idx === riddle.answer_idx && !rewarded) {
      setRewarded(true);
      try {
        // Award 20 coins for correct riddle answer
        await invoke("spend_coins", { amount: -20, reason: "riddle" }); // negative = earn
      } catch {}
    }
  };

  if (!riddle) return <div className="page center"><p>加载中…</p></div>;

  const correct = selected === riddle.answer_idx;

  return (
    <div className="page" style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ fontWeight: 900, fontSize: "1.8rem" }}>🧩 每日谜语</h2>
        <button className="btn btn-glass" onClick={onExit}>← 返回</button>
      </div>

      <div className="glass" style={{ padding: 28, marginBottom: 24 }}>
        <p style={{ fontSize: "1.25rem", lineHeight: 1.8, fontWeight: 600 }}>
          {riddle.text}
        </p>
        <button
          className="btn btn-glass"
          style={{ marginTop: 12, fontSize: "0.85rem", padding: "6px 14px", minHeight: "auto" }}
          onClick={() => setShowHints(!showHints)}
        >
          {showHints ? "🙈 隐藏提示" : "💡 需要帮助？"}
        </button>
        <AnimatePresence>
          {showHints && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}
            >
              {Object.entries(riddle.hint_words).map(([en, zh]) => (
                <span key={en} style={{ background: "rgba(255,215,0,0.15)", borderRadius: 8, padding: "4px 10px", fontSize: "0.9rem" }}>
                  <b>{en}</b> = {zh}
                </span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Options */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {riddle.options.map((opt, i) => {
          const isRight = i === riddle.answer_idx;
          const isChosen = selected === i;
          let bg = "var(--glass-bg)";
          if (selected !== null) {
            if (isRight) bg = "rgba(0,210,160,0.3)";
            else if (isChosen) bg = "rgba(255,107,107,0.3)";
          }
          return (
            <motion.button
              key={i}
              className="btn"
              style={{ padding: 20, fontSize: "1.15rem", fontWeight: 700, background: bg, border: "1.5px solid var(--glass-border)", color: "white" }}
              whileHover={selected === null ? { scale: 1.04 } : {}}
              whileTap={selected === null ? { scale: 0.97 } : {}}
              onClick={() => choose(i)}
              disabled={selected !== null}
            >
              {opt}
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence>
        {selected !== null && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ marginTop: 28, textAlign: "center" }}
          >
            {correct ? (
              <>
                <div style={{ fontSize: 64 }}>🏆</div>
                <h3 style={{ fontSize: "1.8rem", fontWeight: 900, color: "var(--gold)" }}>答对了！+20 🪙</h3>
                <p style={{ opacity: 0.75, marginTop: 4 }}>智慧宝箱已开启！</p>
              </>
            ) : (
              <>
                <div style={{ fontSize: 64 }}>🦉</div>
                <h3 style={{ fontSize: "1.6rem", fontWeight: 900 }}>别灰心！</h3>
                <p style={{ marginTop: 4 }}>答案是: <b style={{ color: "var(--gold)", fontSize: "1.2rem" }}>{riddle.options[riddle.answer_idx]}</b></p>
              </>
            )}
            <button className="btn btn-glass" style={{ marginTop: 20 }} onClick={onExit}>← 返回游乐园</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
