import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";

const EXERCISES = [
  { icon: "⬆️", text: "慢慢向上看，保持 3 秒" },
  { icon: "⬇️", text: "慢慢向下看，保持 3 秒" },
  { icon: "⬅️", text: "慢慢向左看，保持 3 秒" },
  { icon: "➡️", text: "慢慢向右看，保持 3 秒" },
  { icon: "😌", text: "轻轻闭上眼睛，放松一下" },
];

const TOTAL = 60;

export function EyeCareOverlay() {
  const visible    = useAppStore((s) => s.eyeCareVisible);
  const setVisible = useAppStore((s) => s.setEyeCareVisible);
  const [rem, setRem]   = useState(TOTAL);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setRem(TOTAL); setStep(0);

    const tick = setInterval(() => setRem(r => { if (r <= 1) { setVisible(false); return 0; } return r - 1; }), 1000);
    const walk = setInterval(() => setStep(s => (s + 1) % EXERCISES.length), 12000);
    return () => { clearInterval(tick); clearInterval(walk); };
  }, [visible, setVisible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div className="eye-overlay"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}>

          {/* Mascot */}
          <motion.div style={{ fontSize: 88 }} className="float">🦉</motion.div>

          {/* Title */}
          <div style={{ textAlign: "center" }}>
            <h2 style={{ fontSize: "2rem", fontWeight: 900, letterSpacing: "-0.02em" }}>👁️ 护眼时间</h2>
            <p className="t-secondary" style={{ marginTop: 6 }}>奥利说：让眼睛休息一下吧！</p>
          </div>

          {/* Exercise card */}
          <AnimatePresence mode="wait">
            <motion.div key={step} className="glass glass-strong"
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0,  scale: 1 }}
              exit={{    opacity: 0, y: -12, scale: 0.95 }}
              transition={{ duration: 0.35 }}
              style={{ padding: "22px 40px", textAlign: "center", minWidth: 280 }}>
              <div style={{ fontSize: 48, marginBottom: 10 }}>{EXERCISES[step].icon}</div>
              <p style={{ fontSize: "1.25rem", fontWeight: 700 }}>{EXERCISES[step].text}</p>
            </motion.div>
          </AnimatePresence>

          {/* Countdown */}
          <p className="t-secondary" style={{ fontSize: "1rem" }}>
            {rem} 秒后自动关闭
          </p>

          {/* Progress bar */}
          <div className="eye-progress-bar">
            <div className="eye-progress-fill" style={{ width: `${(rem / TOTAL) * 100}%` }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
