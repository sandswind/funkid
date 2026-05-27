import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

export function CoinBadge({ coins }: { coins: number }) {
  const [prev, setPrev]   = useState(coins);
  const [delta, setDelta] = useState<number | null>(null);

  useEffect(() => {
    if (coins === prev) return;
    setDelta(coins - prev);
    setPrev(coins);
    const t = setTimeout(() => setDelta(null), 1600);
    return () => clearTimeout(t);
  }, [coins, prev]);

  return (
    <div style={{ position: "relative", display: "inline-flex" }}>
      <motion.span
        className="coin-badge"
        animate={delta != null && delta > 0 ? { scale: [1, 1.18, 1] } : {}}
        transition={{ duration: 0.3 }}
      >
        🪙 {coins}
      </motion.span>

      <AnimatePresence>
        {delta != null && (
          <motion.span
            key={String(delta)}
            initial={{ y: 0, opacity: 1, x: "-50%" }}
            animate={{ y: -28, opacity: 0, x: "-50%" }}
            exit={{}}
            transition={{ duration: 1.3, ease: "easeOut" }}
            style={{
              position: "absolute", top: -2, left: "50%",
              fontWeight: 900, fontSize: "0.82rem",
              color: delta > 0 ? "var(--c-yellow)" : "var(--c-red)",
              pointerEvents: "none", whiteSpace: "nowrap",
              textShadow: "0 1px 4px rgba(0,0,0,0.6)",
            }}
          >
            {delta > 0 ? `+${delta}` : delta}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
