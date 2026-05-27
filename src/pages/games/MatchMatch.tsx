import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Props { onExit: () => void; }

const PAIRS = [
  { word: "apple", emoji: "🍎" }, { word: "cat",    emoji: "🐱" },
  { word: "dog",   emoji: "🐶" }, { word: "sun",    emoji: "☀️"  },
  { word: "tree",  emoji: "🌳" }, { word: "fish",   emoji: "🐟" },
];

export default function MatchMatch({ onExit }: Props) {
  const [sel, setSel]         = useState<{ side: "w" | "e"; idx: number } | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrong, setWrong]     = useState(false);

  const [wordOrder]  = useState(() => [...PAIRS].sort(() => Math.random() - .5));
  const [emojiOrder] = useState(() => [...PAIRS].sort(() => Math.random() - .5));

  const pairIdx = (word: string) => PAIRS.findIndex(p => p.word === word);
  const isMatchedW = (i: number) => matched.has(pairIdx(wordOrder[i].word));
  const isMatchedE = (i: number) => matched.has(pairIdx(emojiOrder[i].word));

  const pick = (side: "w" | "e", idx: number) => {
    const item = side === "w" ? wordOrder[idx] : emojiOrder[idx];
    if (matched.has(pairIdx(item.word))) return;
    if (!sel) { setSel({ side, idx }); return; }
    if (sel.side === side) { setSel({ side, idx }); return; }

    const a = sel.side === "w" ? wordOrder[sel.idx] : emojiOrder[sel.idx];
    const b = side === "w" ? wordOrder[idx] : emojiOrder[idx];
    if (a.word === b.word) {
      setMatched(m => new Set([...m, pairIdx(a.word)]));
      setSel(null);
    } else {
      setWrong(true); setSel(null);
      setTimeout(() => setWrong(false), 700);
    }
  };

  const isSelW = (i: number) => sel?.side === "w" && sel.idx === i;
  const isSelE = (i: number) => sel?.side === "e" && sel.idx === i;
  const done = matched.size === PAIRS.length;

  return (
    <div className="page">
      <div className="page-header">
        <div><h2 className="page-title">🎴 连连看</h2><p className="page-subtitle">Match Match</p></div>
        <button className="btn btn-glass btn-sm" onClick={onExit}>← 返回</button>
      </div>

      <div className="page-content scroll-y" style={{ padding: "0 32px 32px" }}>
        <p className="t-secondary text-sm" style={{ marginBottom: 16 }}>点击左边英文，再点击右边对应图片，连线消除！</p>

        <div style={{ display: "flex", gap: 16 }}>
          {/* Words */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
            {wordOrder.map((item, i) => (
              <motion.div key={item.word} className="glass"
                style={{
                  padding: "14px 20px", textAlign: "center", fontWeight: 700, fontSize: "1.1rem",
                  cursor: isMatchedW(i) ? "default" : "pointer",
                  opacity: isMatchedW(i) ? 0.3 : 1,
                  borderColor: isSelW(i) ? "var(--c-accent)" : undefined,
                  background: isSelW(i) ? "rgba(79,142,247,0.18)" : undefined,
                }}
                whileHover={!isMatchedW(i) ? { scale: 1.03 } : {}}
                whileTap={!isMatchedW(i) ? { scale: 0.97 } : {}}
                onClick={() => !isMatchedW(i) && pick("w", i)}>
                {item.word}
              </motion.div>
            ))}
          </div>

          {/* Emojis */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
            {emojiOrder.map((item, i) => (
              <motion.div key={item.emoji} className="glass"
                style={{
                  padding: "14px 20px", textAlign: "center", fontSize: "1.8rem",
                  cursor: isMatchedE(i) ? "default" : "pointer",
                  opacity: isMatchedE(i) ? 0.3 : 1,
                  borderColor: isSelE(i) ? "var(--c-accent)" : undefined,
                  background: isSelE(i) ? "rgba(79,142,247,0.18)" : undefined,
                }}
                whileHover={!isMatchedE(i) ? { scale: 1.03 } : {}}
                whileTap={!isMatchedE(i) ? { scale: 0.97 } : {}}
                onClick={() => !isMatchedE(i) && pick("e", i)}>
                {item.emoji}
              </motion.div>
            ))}
          </div>
        </div>

        {wrong && <p className="t-red font-700" style={{ marginTop: 14 }}>❌ 不匹配，再试试！</p>}

        <AnimatePresence>
          {done && (
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
              style={{ marginTop: 28, textAlign: "center" }}>
              <p style={{ fontSize: 60 }}>🎉</p>
              <h3 style={{ fontSize: "1.6rem", fontWeight: 900, marginBottom: 16 }}>全部连对了！</h3>
              <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
                <button className="btn btn-primary" onClick={() => setMatched(new Set())}>再玩</button>
                <button className="btn btn-glass" onClick={onExit}>返回</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
