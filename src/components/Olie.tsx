import { motion, AnimatePresence } from "framer-motion";

export type OlieMood = "idle" | "listening" | "happy" | "cheer" | "sleep";

const MOODS: Record<OlieMood, { emoji: string; anim?: object }> = {
  idle:      { emoji: "🦉" },
  listening: { emoji: "🦉" },
  happy:     { emoji: "🦉" },
  cheer:     { emoji: "🎉" },
  sleep:     { emoji: "🦉" },
};

export function Olie({ mood = "idle", size = 72 }: { mood?: OlieMood; size?: number }) {
  const isFloat   = mood === "idle";
  const isGray    = mood === "sleep";
  const isPulsing = mood === "listening";

  return (
    <div style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      {/* Listening ring */}
      <AnimatePresence>
        {isPulsing && (
          <motion.div
            key="ring"
            style={{
              position: "absolute",
              width: size + 20, height: size + 20,
              borderRadius: "50%",
              border: "2.5px solid rgba(255,214,10,0.55)",
              pointerEvents: "none",
            }}
            animate={{ scale: [1, 1.35, 1], opacity: [0.8, 0.2, 0.8] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        <motion.div
          key={mood}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.6, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 20 }}
          style={{
            fontSize: size, lineHeight: 1,
            filter: isGray ? "grayscale(0.7) brightness(0.7)" : undefined,
            animation: isFloat ? "float 3.2s ease-in-out infinite" : undefined,
            display: "inline-block",
          }}
        >
          {MOODS[mood].emoji}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
