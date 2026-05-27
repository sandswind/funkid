import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

export function CoinBadge({ coins }: { coins: number }) {
  const [prev, setPrev] = useState(coins);
  const [delta, setDelta] = useState<number | null>(null);

  useEffect(() => {
    if (coins !== prev) {
      setDelta(coins - prev);
      setPrev(coins);
      const t = setTimeout(() => setDelta(null), 1500);
      return () => clearTimeout(t);
    }
  }, [coins, prev]);

  return (
    <div style={{ position: "relative", display: "inline-flex" }}>
      <span className="coin-badge">🪙 {coins}</span>
      <AnimatePresence>
        {delta !== null && (
          <motion.span
            key={delta}
            initial={{ y: 0, opacity: 1 }}
            animate={{ y: -28, opacity: 0 }}
            exit={{}}
            transition={{ duration: 1.2 }}
            style={{
              position: "absolute",
              top: 0, left: "50%",
              transform: "translateX(-50%)",
              fontWeight: 800,
              color: delta > 0 ? "#ffd700" : "#ff6b6b",
              pointerEvents: "none",
              whiteSpace: "nowrap",
            }}
          >
            {delta > 0 ? `+${delta}` : delta}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
