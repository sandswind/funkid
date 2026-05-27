import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";

interface Props { onExit: () => void; }
interface Riddle {
  id: number; text: string; options: string[];
  answer_idx: number; hint_words: Record<string, string>;
}

const FALLBACK: Riddle[] = [
  { id:1, text:"I am round and red. I grow on a tree. I am sweet and good to eat. What am I?",
    options:["banana","apple","orange","grape"], answer_idx:1, hint_words:{ round:"圆的", sweet:"甜的", tree:"树" } },
  { id:2, text:"I have four legs but cannot walk. You sit on me every day. What am I?",
    options:["table","dog","chair","bed"], answer_idx:2, hint_words:{ legs:"腿", sit:"坐", four:"四个" } },
  { id:3, text:"I am yellow and bright. I shine in the sky during the day. What am I?",
    options:["moon","star","sun","cloud"], answer_idx:2, hint_words:{ yellow:"黄色", bright:"明亮", sky:"天空" } },
];

export default function DailyRiddle({ onExit }: Props) {
  const [riddle, setRiddle] = useState<Riddle | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [hints, setHints]   = useState(false);
  const [rewarded, setRewarded] = useState(false);

  useEffect(() => {
    const day = Math.floor(Date.now() / 86400000);
    setRiddle(FALLBACK[day % FALLBACK.length]);
  }, []);

  const pick = async (i: number) => {
    if (chosen !== null || !riddle) return;
    setChosen(i);
    if (i === riddle.answer_idx && !rewarded) {
      setRewarded(true);
      try { await invoke("spend_coins", { amount: -20, reason: "riddle" }); } catch {}
    }
  };

  if (!riddle) return <div className="page center"><p className="t-secondary">加载中…</p></div>;
  const correct = chosen === riddle.answer_idx;

  return (
    <div className="page">
      <div className="page-header">
        <div><h2 className="page-title">🧩 每日谜语</h2><p className="page-subtitle">Daily Riddle</p></div>
        <button className="btn btn-glass btn-sm" onClick={onExit}>← 返回</button>
      </div>

      <div className="page-content scroll-y" style={{ padding: "0 32px 32px", display: "flex", flexDirection: "column", gap: 18 }}>

        {/* Riddle card */}
        <div className="glass" style={{ padding: 26 }}>
          <p style={{ fontSize: "1.2rem", lineHeight: 1.85, fontWeight: 600 }}>{riddle.text}</p>
          <button className="btn btn-glass btn-sm" style={{ marginTop: 14 }} onClick={() => setHints(h => !h)}>
            {hints ? "🙈 隐藏提示" : "💡 需要帮助？"}
          </button>
          <AnimatePresence>
            {hints && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }} style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
                {Object.entries(riddle.hint_words).map(([en, zh]) => (
                  <span key={en} style={{ background: "rgba(255,214,10,0.14)", border: "1px solid rgba(255,214,10,0.28)",
                    borderRadius: "var(--r-full)", padding: "4px 12px", fontSize: "0.88rem" }}>
                    <b>{en}</b> = {zh}
                  </span>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Options grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {riddle.options.map((opt, i) => {
            const isRight  = i === riddle.answer_idx;
            const isPicked = chosen === i;
            let borderColor = "var(--glass-stroke)";
            let bg = "var(--glass-fill)";
            if (chosen !== null) {
              if (isRight)        { bg = "rgba(48,209,88,0.20)";  borderColor = "var(--c-green)"; }
              else if (isPicked)  { bg = "rgba(255,69,58,0.20)";  borderColor = "var(--c-red)"; }
            }
            return (
              <motion.button key={i}
                className="btn"
                style={{ padding: 20, fontSize: "1.1rem", fontWeight: 700, background: bg,
                  border: `1.5px solid ${borderColor}`, color: "var(--t-primary)", borderRadius: "var(--r-lg)" }}
                whileHover={chosen === null ? { scale: 1.03 } : {}}
                whileTap={chosen === null ? { scale: 0.97 } : {}}
                onClick={() => pick(i)} disabled={chosen !== null}>
                {opt}
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence>
          {chosen !== null && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              style={{ textAlign: "center", paddingTop: 8 }}>
              <p style={{ fontSize: 60 }}>{correct ? "🏆" : "🦉"}</p>
              <h3 style={{ fontSize: "1.5rem", fontWeight: 900, color: correct ? "var(--c-yellow)" : "var(--t-primary)" }}>
                {correct ? "答对了！+20 🪙" : "别灰心！"}
              </h3>
              {!correct && (
                <p style={{ marginTop: 8 }}>
                  答案是：<b style={{ color: "var(--c-yellow)", fontSize: "1.1rem" }}>{riddle.options[riddle.answer_idx]}</b>
                </p>
              )}
              <button className="btn btn-glass" style={{ marginTop: 18 }} onClick={onExit}>← 返回游乐园</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
