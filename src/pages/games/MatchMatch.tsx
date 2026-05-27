import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Props { onExit: () => void; }

const PAIRS = [
  { word: "apple",  emoji: "🍎" },
  { word: "cat",    emoji: "🐱" },
  { word: "dog",    emoji: "🐶" },
  { word: "sun",    emoji: "☀️" },
  { word: "tree",   emoji: "🌳" },
  { word: "fish",   emoji: "🐟" },
];

export default function MatchMatch({ onExit }: Props) {
  const [selected, setSelected] = useState<{ side: "word" | "emoji"; idx: number } | null>(null);
  const [matched, setMatched]   = useState<Set<number>>(new Set());
  const [error, setError]       = useState(false);

  const [wordOrder]  = useState(() => [...PAIRS].sort(() => Math.random() - 0.5));
  const [emojiOrder] = useState(() => [...PAIRS].sort(() => Math.random() - 0.5));

  const finished = matched.size === PAIRS.length;

  const handleSelect = (side: "word" | "emoji", idx: number) => {
    if (finished) return;
    const item = side === "word" ? wordOrder[idx] : emojiOrder[idx];
    if (matched.has(PAIRS.findIndex((p) => p.word === item.word))) return;

    if (!selected) {
      setSelected({ side, idx });
      return;
    }

    if (selected.side === side) {
      setSelected({ side, idx });
      return;
    }

    const a = selected.side === "word" ? wordOrder[selected.idx] : emojiOrder[selected.idx];
    const b = side === "word" ? wordOrder[idx] : emojiOrder[idx];

    if (a.word === b.word) {
      const pairIdx = PAIRS.findIndex((p) => p.word === a.word);
      setMatched((m) => new Set([...m, pairIdx]));
      setSelected(null);
    } else {
      setError(true);
      setTimeout(() => { setError(false); setSelected(null); }, 700);
    }
  };

  const isSelectedItem = (side: "word" | "emoji", idx: number) =>
    selected?.side === side && selected?.idx === idx;

  const isMatchedWord = (idx: number) => {
    const pairIdx = PAIRS.findIndex((p) => p.word === wordOrder[idx].word);
    return matched.has(pairIdx);
  };
  const isMatchedEmoji = (idx: number) => {
    const pairIdx = PAIRS.findIndex((p) => p.word === emojiOrder[idx].word);
    return matched.has(pairIdx);
  };

  return (
    <div className="page" style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ fontWeight: 900, fontSize: "1.8rem" }}>🎴 单词连连看</h2>
        <button className="btn btn-glass" onClick={onExit}>← 返回</button>
      </div>

      <p style={{ opacity: 0.75, marginBottom: 20 }}>点击左边的英文单词，再点击右边匹配的图片，连线消除！</p>

      <div style={{ display: "flex", gap: 32 }}>
        {/* Words */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1 }}>
          {wordOrder.map((item, i) => (
            <motion.div
              key={item.word}
              className="glass"
              style={{
                padding: "14px 20px", textAlign: "center", cursor: isMatchedWord(i) ? "default" : "pointer",
                fontSize: "1.2rem", fontWeight: 700,
                opacity: isMatchedWord(i) ? 0.3 : 1,
                background: isSelectedItem("word", i) ? "rgba(255,215,0,0.25)" : undefined,
                border: isSelectedItem("word", i) ? "2px solid var(--gold)" : undefined,
              }}
              whileHover={!isMatchedWord(i) ? { scale: 1.04 } : {}}
              onClick={() => !isMatchedWord(i) && handleSelect("word", i)}
            >
              {item.word}
            </motion.div>
          ))}
        </div>

        {/* Emojis */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1 }}>
          {emojiOrder.map((item, i) => (
            <motion.div
              key={item.emoji}
              className="glass"
              style={{
                padding: "14px 20px", textAlign: "center", cursor: isMatchedEmoji(i) ? "default" : "pointer",
                fontSize: "2rem",
                opacity: isMatchedEmoji(i) ? 0.3 : 1,
                background: isSelectedItem("emoji", i) ? "rgba(255,215,0,0.25)" : undefined,
                border: isSelectedItem("emoji", i) ? "2px solid var(--gold)" : undefined,
              }}
              whileHover={!isMatchedEmoji(i) ? { scale: 1.04 } : {}}
              onClick={() => !isMatchedEmoji(i) && handleSelect("emoji", i)}
            >
              {item.emoji}
            </motion.div>
          ))}
        </div>
      </div>

      {error && (
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ color: "var(--coral)", fontWeight: 700, marginTop: 16 }}
        >
          ❌ 不匹配，再试试！
        </motion.p>
      )}

      <AnimatePresence>
        {finished && (
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ marginTop: 32, textAlign: "center" }}
          >
            <div style={{ fontSize: 64 }}>🎉</div>
            <h3 style={{ fontSize: "1.8rem", fontWeight: 900 }}>全部连对了！</h3>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 16 }}>
              <button className="btn btn-primary" onClick={() => { setMatched(new Set()); }}>🔄 再玩</button>
              <button className="btn btn-glass" onClick={onExit}>← 返回</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
