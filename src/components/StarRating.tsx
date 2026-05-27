import { motion } from "framer-motion";

interface StarRatingProps {
  stars: number; // 0–3
  size?: number;
}

export function StarRating({ stars, size = 32 }: StarRatingProps) {
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {[1, 2, 3].map((n) => (
        <motion.span
          key={n}
          className={`star${n > stars ? " star-dim" : ""}`}
          style={{ fontSize: size }}
          initial={n <= stars ? { scale: 0 } : {}}
          animate={n <= stars ? { scale: 1 } : {}}
          transition={{ delay: (n - 1) * 0.15, type: "spring", stiffness: 300 }}
        >
          ⭐
        </motion.span>
      ))}
    </div>
  );
}
