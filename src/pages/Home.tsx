import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAppStore } from "../store/useAppStore";
import { StarRating } from "../components/StarRating";
import { Olie } from "../components/Olie";

const QUICK_LINKS = [
  { to: "/read",   icon: "🔊", title: "智能朗读",   color: "#667eea" },
  { to: "/speak",  icon: "🎤", title: "AI 跟读",    color: "#764ba2" },
  { to: "/dict",   icon: "📖", title: "魔法字典",   color: "#00d2a0" },
  { to: "/play",   icon: "🎮", title: "游乐园",     color: "#ffd700" },
];

export default function Home() {
  const navigate = useNavigate();
  const { progress, fetchProgress } = useAppStore();

  useEffect(() => { fetchProgress(); }, [fetchProgress]);

  return (
    <div className="page scroll-y" style={{ padding: 32 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: "2rem", fontWeight: 900 }}>
            👋 你好，{progress ? "小朋友" : "..."}！
          </h1>
          <p style={{ color: "rgba(255,255,255,0.75)", marginTop: 4 }}>
            今天一起来学英语吧 ✨
          </p>
        </div>
        <Olie mood="idle" size={72} />
      </div>

      {/* Today stats */}
      {progress && (
        <div className="glass" style={{ padding: 24, marginBottom: 32, display: "flex", gap: 32, flexWrap: "wrap" }}>
          <StatCard icon="⭐" label="今日星星" value={progress.stars} />
          <StatCard icon="🪙" label="金币余额" value={progress.coins_balance} />
          <StatCard icon="📚" label="朗读时长" value={`${progress.read_minutes} 分钟`} />
          <StatCard icon="🔥" label="连续天数" value={`${progress.streak_days} 天`} />
          <div>
            <p style={{ fontSize: "0.8rem", marginBottom: 6, opacity: 0.75 }}>今日跟读</p>
            <StarRating stars={Math.min(progress.stars, 3)} />
          </div>
          {!progress.game_unlocked && (
            <div style={{ background: "rgba(255,107,107,0.2)", borderRadius: 12, padding: "10px 16px" }}>
              <p style={{ fontSize: "0.85rem" }}>
                🎮 还需 <b style={{ color: "var(--gold)" }}>{progress.stars_to_unlock - progress.stars}</b> 颗星解锁游戏
              </p>
            </div>
          )}
        </div>
      )}

      {/* Quick navigation */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        {QUICK_LINKS.map(({ to, icon, title, color }) => (
          <motion.div
            key={to}
            className="glass"
            style={{ padding: 28, cursor: "pointer", textAlign: "center", borderTop: `3px solid ${color}` }}
            whileHover={{ scale: 1.04, y: -4 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate(to)}
          >
            <div style={{ fontSize: 48, marginBottom: 12 }}>{icon}</div>
            <p style={{ fontWeight: 800, fontSize: "1.1rem" }}>{title}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: string; label: string; value: string | number }) {
  return (
    <div>
      <p style={{ fontSize: "0.8rem", opacity: 0.75, marginBottom: 2 }}>{label}</p>
      <p style={{ fontWeight: 800, fontSize: "1.3rem" }}>{icon} {value}</p>
    </div>
  );
}
