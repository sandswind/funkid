import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Props { onExit: () => void; }

const WORDS: { en: string; zh: string }[] = [
  { en: "apple",  zh: "苹果 🍎" },
  { en: "cat",    zh: "猫 🐱" },
  { en: "dog",    zh: "狗 🐶" },
  { en: "bird",   zh: "鸟 🐦" },
  { en: "fish",   zh: "鱼 🐟" },
  { en: "sun",    zh: "太阳 ☀️" },
  { en: "moon",   zh: "月亮 🌙" },
  { en: "star",   zh: "星星 ⭐" },
  { en: "tree",   zh: "树 🌳" },
  { en: "book",   zh: "书 📚" },
];

const MOLE_COUNT = 6;
const GAME_DURATION = 45;

export default function WhackAMole({ onExit }: Props) {
  const [score, setScore] = useState(0);
  const [hp, setHp]       = useState(3);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [started, setStarted]   = useState(false);
  const [finished, setFinished] = useState(false);
  const [target, setTarget]   = useState<{ en: string; zh: string } | null>(null);
  const [moles, setMoles]     = useState<(string | null)[]>(Array(MOLE_COUNT).fill(null));
  const [whacked, setWhacked] = useState<number | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const moleRef  = useRef<ReturnType<typeof setInterval> | null>(null);

  const pickNewRound = useCallback(() => {
    const t = WORDS[Math.floor(Math.random() * WORDS.length)];
    setTarget(t);
    // Populate moles with target + distractors
    const distractors = WORDS.filter((w) => w.en !== t.en)
      .sort(() => Math.random() - 0.5)
      .slice(0, MOLE_COUNT - 1)
      .map((w) => w.en);
    const all = [...distractors, t.en].sort(() => Math.random() - 0.5);
    setMoles(all);
  }, []);

  const start = () => {
    setStarted(true);
    pickNewRound();
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { endGame(); return 0; }
        return t - 1;
      });
    }, 1000);
    moleRef.current = setInterval(pickNewRound, 3500);
  };

  const endGame = () => {
    clearInterval(timerRef.current!);
    clearInterval(moleRef.current!);
    setFinished(true);
  };

  useEffect(() => () => {
    clearInterval(timerRef.current!);
    clearInterval(moleRef.current!);
  }, []);

  const whack = (idx: number) => {
    if (!started || finished) return;
    const word = moles[idx];
    if (!word || !target) return;
    setWhacked(idx);
    setTimeout(() => setWhacked(null), 400);

    if (word === target.en) {
      setScore((s) => s + 10);
    } else {
      setHp((h) => { if (h - 1 <= 0) endGame(); return Math.max(0, h - 1); });
    }
    pickNewRound();
  };

  return (
    <div className="page" style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ fontWeight: 900, fontSize: "1.8rem" }}>🔨 打地鼠</h2>
        <button className="btn btn-glass" onClick={onExit}>← 返回</button>
      </div>

      {!started && !finished && (
        <div className="center" style={{ flexDirection: "column", gap: 20, height: 300 }}>
          <p style={{ fontSize: "1.2rem", opacity: 0.8 }}>看到中文提示，快速敲击正确的英文单词地鼠！</p>
          <button className="btn btn-primary btn-large" onClick={start}>🚀 开始游戏</button>
        </div>
      )}

      {started && !finished && (
        <>
          {/* HUD */}
          <div style={{ display: "flex", gap: 24, marginBottom: 20, alignItems: "center" }}>
            <span style={{ fontWeight: 800 }}>得分: {score}</span>
            <span>{"❤️".repeat(hp)}{"🖤".repeat(3 - hp)}</span>
            <span style={{ marginLeft: "auto", fontWeight: 700, color: timeLeft < 10 ? "var(--coral)" : undefined }}>
              ⏱️ {timeLeft}s
            </span>
          </div>

          {/* Target prompt */}
          {target && (
            <div className="glass" style={{ padding: "16px 24px", marginBottom: 24, textAlign: "center", fontSize: "1.6rem", fontWeight: 800 }}>
              找到: {target.zh}
            </div>
          )}

          {/* Mole grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            {moles.map((word, i) => (
              <motion.div
                key={i}
                className="glass"
                style={{
                  padding: 24, textAlign: "center", cursor: "pointer",
                  fontSize: "1.2rem", fontWeight: 700, minHeight: 80,
                  background: whacked === i ? "rgba(255,215,0,0.3)" : undefined,
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => whack(i)}
              >
                🐭 {word ?? "…"}
              </motion.div>
            ))}
          </div>
        </>
      )}

      {finished && (
        <div className="center" style={{ flexDirection: "column", gap: 20, height: 320 }}>
          <div style={{ fontSize: 72 }}>🎉</div>
          <h3 style={{ fontSize: "2rem", fontWeight: 900 }}>游戏结束！</h3>
          <p style={{ fontSize: "1.4rem" }}>最终得分: <b style={{ color: "var(--gold)" }}>{score}</b></p>
          <div style={{ display: "flex", gap: 12 }}>
            <button className="btn btn-primary" onClick={() => { setScore(0); setHp(3); setTimeLeft(GAME_DURATION); setStarted(false); setFinished(false); }}>🔄 再玩一次</button>
            <button className="btn btn-glass" onClick={onExit}>← 返回</button>
          </div>
        </div>
      )}
    </div>
  );
}
