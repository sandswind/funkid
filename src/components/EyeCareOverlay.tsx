import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";

const EYE_EXERCISES = [
  "👀 向上看，保持 3 秒",
  "👀 向下看，保持 3 秒",
  "👀 向左看，保持 3 秒",
  "👀 向右看，保持 3 秒",
  "😌 闭眼休息，放松一下",
];

export function EyeCareOverlay() {
  const visible = useAppStore((s) => s.eyeCareVisible);
  const setVisible = useAppStore((s) => s.setEyeCareVisible);
  const [remaining, setRemaining] = useState(60);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setRemaining(60);
    setStep(0);

    const countdown = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) { clearInterval(countdown); setVisible(false); return 0; }
        return r - 1;
      });
    }, 1000);

    const stepTimer = setInterval(() => {
      setStep((s) => (s + 1) % EYE_EXERCISES.length);
    }, 12000);

    return () => { clearInterval(countdown); clearInterval(stepTimer); };
  }, [visible, setVisible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="eye-care-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div style={{ fontSize: 80 }} className="anim-float">🦉</div>
          <h2>👁️ 护眼时间！</h2>
          <p>奥利说：让眼睛休息一下吧！</p>
          <div className="glass" style={{ padding: "16px 32px", fontSize: "1.4rem", fontWeight: 700 }}>
            {EYE_EXERCISES[step]}
          </div>
          <p style={{ fontSize: "1.1rem" }}>
            {remaining} 秒后自动关闭
          </p>
          <div style={{ width: 200, height: 8, background: "rgba(255,255,255,0.2)", borderRadius: 4, overflow: "hidden" }}>
            <motion.div
              style={{ height: "100%", background: "var(--emerald)", borderRadius: 4 }}
              animate={{ width: `${(remaining / 60) * 100}%` }}
              transition={{ duration: 1 }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
