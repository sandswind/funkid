import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Props { onExit: () => void; }

const WORDS = [
  { en: "apple", zh: "苹果 🍎" }, { en: "cat",  zh: "猫 🐱" }, { en: "dog",  zh: "狗 🐶" },
  { en: "bird",  zh: "鸟 🐦" },  { en: "fish", zh: "鱼 🐟" }, { en: "sun",  zh: "太阳 ☀️" },
  { en: "moon",  zh: "月亮 🌙" }, { en: "star", zh: "星星 ⭐"}, { en: "tree", zh: "树 🌳" },
  { en: "book",  zh: "书 📚" },
];
const MOLES = 6, DURATION = 45;

export default function WhackAMole({ onExit }: Props) {
  const [score, setScore]     = useState(0);
  const [hp, setHp]           = useState(3);
  const [time, setTime]       = useState(DURATION);
  const [started, setStarted] = useState(false);
  const [done, setDone]       = useState(false);
  const [target, setTarget]   = useState<{ en: string; zh: string } | null>(null);
  const [moles, setMoles]     = useState<string[]>([]);
  const [hit, setHit]         = useState<number | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const moleRef  = useRef<ReturnType<typeof setInterval>>();

  const round = useCallback(() => {
    const t = WORDS[Math.floor(Math.random() * WORDS.length)];
    setTarget(t);
    const decoys = WORDS.filter(w => w.en !== t.en).sort(() => Math.random() - .5).slice(0, MOLES - 1).map(w => w.en);
    setMoles([...decoys, t.en].sort(() => Math.random() - .5));
  }, []);

  const end = useCallback(() => {
    clearInterval(timerRef.current); clearInterval(moleRef.current); setDone(true);
  }, []);

  const start = () => {
    setStarted(true); round();
    timerRef.current = setInterval(() => setTime(t => { if (t <= 1) { end(); return 0; } return t - 1; }), 1000);
    moleRef.current  = setInterval(round, 3200);
  };

  useEffect(() => () => { clearInterval(timerRef.current); clearInterval(moleRef.current); }, []);

  const whack = (i: number) => {
    if (!started || done || !target) return;
    setHit(i); setTimeout(() => setHit(null), 320);
    if (moles[i] === target.en) setScore(s => s + 10);
    else { const nh = hp - 1; setHp(nh); if (nh <= 0) end(); }
    round();
  };

  return (
    <div className="page">
      <div className="page-header">
        <div><h2 className="page-title">🔨 打地鼠</h2><p className="page-subtitle">Word Whack-a-Mole</p></div>
        <button className="btn btn-glass btn-sm" onClick={onExit}>← 返回</button>
      </div>

      <div className="page-content scroll-y" style={{ padding: "0 32px 32px", display: "flex", flexDirection: "column", gap: 16 }}>
        {!started && !done && (
          <div className="center" style={{ flex: 1, flexDirection: "column", gap: 20 }}>
            <span style={{ fontSize: 80 }}>🐭</span>
            <p className="t-secondary text-sm" style={{ textAlign: "center" }}>看到中文提示，快速点击对应英文地鼠！</p>
            <button className="btn btn-primary btn-lg" onClick={start}>🚀 开始游戏</button>
          </div>
        )}

        {started && !done && (
          <>
            {/* HUD */}
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <span className="font-800">得分 {score}</span>
              <span>{"❤️".repeat(hp)}{"🖤".repeat(3 - hp)}</span>
              <span style={{ marginLeft: "auto", fontWeight: 700, color: time < 10 ? "var(--c-red)" : "var(--t-secondary)" }}>⏱ {time}s</span>
            </div>
            {/* Time bar */}
            <div style={{ height: 5, borderRadius: "var(--r-full)", background: "rgba(255,255,255,0.10)" }}>
              <div style={{ height: "100%", borderRadius: "var(--r-full)", background: time < 10 ? "var(--c-red)" : "var(--c-accent)",
                width: `${(time / DURATION) * 100}%`, transition: "width 1s linear, background 0.3s" }} />
            </div>
            {/* Target */}
            {target && (
              <div className="glass" style={{ padding: "16px 24px", textAlign: "center", fontSize: "1.5rem", fontWeight: 800 }}>
                找到：{target.zh}
              </div>
            )}
            {/* Mole grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
              {moles.map((w, i) => (
                <motion.div key={i} className="feature-card"
                  style={{ textAlign: "center", padding: 22, fontSize: "1.1rem", fontWeight: 700,
                    background: hit === i ? "rgba(255,214,10,0.25)" : undefined }}
                  whileTap={{ scale: 0.9 }} onClick={() => whack(i)}>
                  🐭 {w}
                </motion.div>
              ))}
            </div>
          </>
        )}

        {done && (
          <div className="center" style={{ flex: 1, flexDirection: "column", gap: 16 }}>
            <span style={{ fontSize: 72 }}>🏆</span>
            <h3 style={{ fontSize: "1.8rem", fontWeight: 900 }}>游戏结束！</h3>
            <p style={{ fontSize: "1.4rem" }}>得分：<b style={{ color: "var(--c-yellow)" }}>{score}</b></p>
            <div style={{ display: "flex", gap: 12 }}>
              <button className="btn btn-primary" onClick={() => { setScore(0); setHp(3); setTime(DURATION); setStarted(false); setDone(false); }}>再玩</button>
              <button className="btn btn-glass" onClick={onExit}>返回</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
