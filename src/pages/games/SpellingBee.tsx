import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Props { onExit: () => void; }

const WORDS = [
  { word: "apple",  hint: "🍎 红色的水果", emoji: "🍎" },
  { word: "elephant", hint: "🐘 大大的动物", emoji: "🐘" },
  { word: "rainbow",  hint: "🌈 雨后彩色弧线", emoji: "🌈" },
  { word: "butterfly", hint: "🦋 会飞的昆虫", emoji: "🦋" },
  { word: "penguin", hint: "🐧 南极的黑白鸟", emoji: "🐧" },
];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const MAX_WRONG = 5;

export default function SpellingBee({ onExit }: Props) {
  const [wordIdx, setWordIdx] = useState(() => Math.floor(Math.random() * WORDS.length));
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [wrong, setWrong]     = useState(0);

  const { word, hint, emoji } = WORDS[wordIdx];
  const upper = word.toUpperCase();
  const won  = upper.split("").every((c) => guessed.has(c));
  const lost = wrong >= MAX_WRONG;

  const guess = (letter: string) => {
    if (won || lost || guessed.has(letter)) return;
    setGuessed((g) => new Set([...g, letter]));
    if (!upper.includes(letter)) setWrong((w) => w + 1);
  };

  const next = () => {
    setWordIdx((i) => (i + 1) % WORDS.length);
    setGuessed(new Set());
    setWrong(0);
  };

  const rocket = (MAX_WRONG - wrong) / MAX_WRONG;

  return (
    <div className="page" style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ fontWeight: 900, fontSize: "1.8rem" }}>🚀 拼写挑战</h2>
        <button className="btn btn-glass" onClick={onExit}>← 返回</button>
      </div>

      {/* Hint */}
      <div className="glass" style={{ padding: 20, marginBottom: 24, textAlign: "center", fontSize: "1.4rem" }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>{emoji}</div>
        <p style={{ fontWeight: 700 }}>{hint}</p>
      </div>

      {/* Rocket progress */}
      <div style={{ marginBottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 28 }}>🚀</span>
        <div style={{ flex: 1, height: 10, background: "rgba(255,255,255,0.2)", borderRadius: 5, overflow: "hidden" }}>
          <motion.div
            style={{ height: "100%", background: "var(--emerald)", borderRadius: 5 }}
            animate={{ width: `${rocket * 100}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
        <span style={{ fontSize: "0.9rem", opacity: 0.75 }}>{MAX_WRONG - wrong} 次机会</span>
      </div>

      {/* Word blanks */}
      <div style={{ display: "flex", gap: 12, justifyContent: "center", marginBottom: 32 }}>
        {upper.split("").map((c, i) => (
          <div
            key={i}
            style={{
              width: 42, height: 52, borderBottom: "3px solid rgba(255,255,255,0.6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "1.8rem", fontWeight: 900,
              color: guessed.has(c) ? "var(--gold)" : "transparent",
            }}
          >
            {c}
          </div>
        ))}
      </div>

      {/* Alphabet keyboard */}
      {!won && !lost && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
          {ALPHABET.map((l) => {
            const used = guessed.has(l);
            const correct = upper.includes(l);
            return (
              <motion.button
                key={l}
                className="btn"
                style={{
                  width: 44, height: 44, padding: 0, fontSize: "1rem", fontWeight: 700,
                  background: used ? (correct ? "rgba(0,210,160,0.35)" : "rgba(255,107,107,0.3)") : "var(--glass-bg)",
                  color: used ? (correct ? "var(--emerald)" : "var(--coral)") : "white",
                  border: "1px solid var(--glass-border)",
                  cursor: used ? "default" : "pointer",
                }}
                whileTap={!used ? { scale: 0.85 } : {}}
                onClick={() => guess(l)}
                disabled={used}
              >
                {l}
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Result */}
      <AnimatePresence>
        {(won || lost) && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ textAlign: "center", marginTop: 32 }}
          >
            <div style={{ fontSize: 72 }}>{won ? "🏆" : "💥"}</div>
            <h3 style={{ fontSize: "1.8rem", fontWeight: 900 }}>{won ? "太棒了！" : "别气馁！"}</h3>
            {lost && <p style={{ fontSize: "1.2rem", marginTop: 8 }}>答案是: <b style={{ color: "var(--gold)" }}>{upper}</b></p>}
            <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 20 }}>
              <button className="btn btn-primary" onClick={next}>下一题 →</button>
              <button className="btn btn-glass" onClick={onExit}>← 返回</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
