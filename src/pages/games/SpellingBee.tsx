import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Props { onExit: () => void; }

const WORDS = [
  { word: "apple",     hint: "🍎 红色甜甜的水果" },
  { word: "elephant",  hint: "🐘 最大的陆地动物" },
  { word: "rainbow",   hint: "🌈 雨后天空的彩色弧线" },
  { word: "butterfly", hint: "🦋 美丽的飞翔昆虫" },
  { word: "penguin",   hint: "🐧 南极的黑白小鸟" },
];
const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const MAX_WRONG = 5;

export default function SpellingBee({ onExit }: Props) {
  const [idx, setIdx]       = useState(() => Math.floor(Math.random() * WORDS.length));
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [wrong, setWrong]   = useState(0);

  const { word, hint } = WORDS[idx];
  const upper = word.toUpperCase();
  const won   = upper.split("").every(c => guessed.has(c));
  const lost  = wrong >= MAX_WRONG;

  const guess = (l: string) => {
    if (won || lost || guessed.has(l)) return;
    setGuessed(g => new Set([...g, l]));
    if (!upper.includes(l)) setWrong(w => w + 1);
  };

  const next = () => { setIdx(i => (i + 1) % WORDS.length); setGuessed(new Set()); setWrong(0); };

  return (
    <div className="page">
      <div className="page-header">
        <div><h2 className="page-title">🚀 拼写挑战</h2><p className="page-subtitle">Spelling Bee</p></div>
        <button className="btn btn-glass btn-sm" onClick={onExit}>← 返回</button>
      </div>

      <div className="page-content scroll-y" style={{ padding: "0 32px 32px", display: "flex", flexDirection: "column", gap: 18 }}>

        {/* Hint */}
        <div className="glass" style={{ padding: 22, textAlign: "center" }}>
          <p style={{ fontSize: "1.2rem", fontWeight: 700 }}>{hint}</p>
        </div>

        {/* Rocket progress */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 24 }}>🚀</span>
          <div style={{ flex: 1, height: 8, borderRadius: "var(--r-full)", background: "rgba(255,255,255,0.10)" }}>
            <div style={{ height: "100%", borderRadius: "var(--r-full)", transition: "width 0.4s ease",
              background: "linear-gradient(90deg,var(--c-accent),var(--c-teal))",
              width: `${((MAX_WRONG - wrong) / MAX_WRONG) * 100}%` }} />
          </div>
          <span className="text-sm t-secondary">{MAX_WRONG - wrong} 次机会</span>
        </div>

        {/* Blanks */}
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          {upper.split("").map((c, i) => (
            <div key={i} style={{ width: 44, borderBottom: "3px solid rgba(255,255,255,0.45)",
              textAlign: "center", paddingBottom: 4, fontSize: "1.8rem", fontWeight: 900,
              color: guessed.has(c) ? "var(--c-yellow)" : "transparent" }}>
              {c}
            </div>
          ))}
        </div>

        {/* Alphabet */}
        {!won && !lost && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, justifyContent: "center" }}>
            {ALPHA.map(l => {
              const used = guessed.has(l);
              const good = upper.includes(l);
              return (
                <motion.button key={l} whileTap={!used ? { scale: 0.85 } : {}}
                  className="btn btn-sm"
                  style={{
                    width: 42, height: 42, padding: 0, fontWeight: 700,
                    background: used ? (good ? "rgba(48,209,88,0.22)" : "rgba(255,69,58,0.20)") : "var(--glass-fill)",
                    color: used ? (good ? "var(--c-green)" : "var(--c-red)") : "var(--t-primary)",
                    border: "1px solid var(--glass-stroke)",
                    cursor: used ? "default" : "pointer",
                  }}
                  onClick={() => guess(l)} disabled={used}>
                  {l}
                </motion.button>
              );
            })}
          </div>
        )}

        <AnimatePresence>
          {(won || lost) && (
            <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
              style={{ textAlign: "center", paddingTop: 8 }}>
              <p style={{ fontSize: 64, marginBottom: 8 }}>{won ? "🏆" : "💥"}</p>
              <h3 style={{ fontSize: "1.6rem", fontWeight: 900 }}>{won ? "太棒了！" : "别气馁！"}</h3>
              {lost && <p style={{ marginTop: 8 }}>答案是：<b style={{ color: "var(--c-yellow)", fontSize: "1.2rem" }}>{upper}</b></p>}
              <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 18 }}>
                <button className="btn btn-primary" onClick={next}>下一题 →</button>
                <button className="btn btn-glass" onClick={onExit}>返回</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
