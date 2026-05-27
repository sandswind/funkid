import { motion, AnimatePresence } from "framer-motion";

export type OlieMood = "idle" | "listening" | "happy" | "cheer" | "sleep";

interface OlieProps {
  mood?: OlieMood;
  size?: number;
}

const MOOD_EMOJI: Record<OlieMood, string> = {
  idle:      "🦉",
  listening: "🦉",   // ears perked (we use CSS ring animation)
  happy:     "🦉",
  cheer:     "🎉",
  sleep:     "😴",
};

export function Olie({ mood = "idle", size = 72 }: OlieProps) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={mood}
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.7, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 18 }}
        style={{
          fontSize: size,
          lineHeight: 1,
          display: "inline-block",
          filter: mood === "sleep" ? "grayscale(0.5)" : undefined,
          animation: mood === "idle" ? "float 3s ease-in-out infinite" : undefined,
        }}
        title="Olie"
      >
        {MOOD_EMOJI[mood]}
        {mood === "listening" && (
          <motion.div
            style={{
              position: "absolute",
              inset: -8,
              borderRadius: "50%",
              border: "3px solid rgba(255,215,0,0.6)",
            }}
            animate={{ scale: [1, 1.3, 1], opacity: [1, 0.4, 1] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
