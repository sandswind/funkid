import { motion } from "framer-motion";

interface StarRatingProps { stars: number; size?: number; }

export function StarRating({ stars, size = 30 }: StarRatingProps) {
  return (
    <div className="star-wrap">
      {[1, 2, 3].map((n) => {
        const lit = n <= stars;
        return (
          <motion.span
            key={n}
            className={`star${lit ? "" : " star-dim"}`}
            style={{ fontSize: size }}
            initial={lit ? { scale: 0, rotate: -30 } : { scale: 1 }}
            animate={lit ? { scale: 1, rotate: 0 }  : { scale: 1 }}
            transition={{ delay: (n - 1) * 0.14, type: "spring", stiffness: 380, damping: 18 }}
          >
            ⭐
          </motion.span>
        );
      })}
    </div>
  );
}
