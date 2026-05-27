import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAppStore } from "../store/useAppStore";
import { StarRating } from "../components/StarRating";
import { Olie } from "../components/Olie";

const CARDS = [
  { to: "/read",  icon: "🔊", title: "智能朗读",  sub: "Read Aloud",    glow: "rgba(79,142,247,0.40)",  accent: "#4f8ef7" },
  { to: "/speak", icon: "🎤", title: "AI 跟读",   sub: "Read After Me", glow: "rgba(191,90,242,0.40)", accent: "#bf5af2" },
  { to: "/dict",  icon: "📖", title: "魔法字典",  sub: "Dictionary",    glow: "rgba(80,200,120,0.40)",  accent: "#30d158" },
  { to: "/play",  icon: "🎮", title: "游乐园",    sub: "Playground",    glow: "rgba(255,159,10,0.40)",  accent: "#ff9f0a" },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 340, damping: 26 } } };

export default function Home() {
  const navigate = useNavigate();
  const { progress, fetchProgress } = useAppStore();
  useEffect(() => { fetchProgress(); }, [fetchProgress]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "早上好 ☀️";
    if (h < 18) return "下午好 🌤";
    return "晚上好 🌙";
  })();

  return (
    <div className="page">
      <div className="page-content scroll-y" style={{ padding: "0 32px 24px" }}>

        {/* ── Hero ── */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", paddingTop: 32, paddingBottom: 24 }}>
          <div>
            <p style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--t-secondary)", marginBottom: 4, letterSpacing: "0.04em", textTransform: "uppercase" }}>
              {greeting}
            </p>
            <h1 style={{ fontSize: "2.4rem", fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1, fontFamily: "var(--font-display)" }}>
              {progress?.stars != null ? `你好，小朋友！` : "FunEng Buddy"}
            </h1>
            <p className="t-secondary" style={{ marginTop: 6, fontSize: "0.95rem" }}>趣学英语小精灵 🦉</p>
          </div>
          <Olie mood="idle" size={72} />
        </div>

        {/* ── Today widgets ── */}
        {progress && (
          <motion.div
            variants={container} initial="hidden" animate="show"
            style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 28 }}
          >
            <Widget variants={item} icon="⭐" value={progress.stars}            label="今日星星"  accent="#ffd60a" />
            <Widget variants={item} icon="🪙" value={progress.coins_balance}    label="金币余额"  accent="#ff9f0a" />
            <Widget variants={item} icon="📚" value={`${progress.read_minutes}m`} label="朗读时长" accent="#4f8ef7" />
            <Widget variants={item} icon="🔥" value={`${progress.streak_days}d`}  label="连续天数" accent="#ff453a" />
          </motion.div>
        )}

        {/* ── Progress bar to unlock games ── */}
        {progress && !progress.game_unlocked && (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="glass" style={{ padding: "14px 20px", marginBottom: 24, display: "flex", alignItems: "center", gap: 14 }}
          >
            <span style={{ fontSize: "1.4rem" }}>🎮</span>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--t-secondary)" }}>解锁游戏进度</span>
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--c-yellow)" }}>
                  {progress.stars} / {progress.stars_to_unlock} ⭐
                </span>
              </div>
              <div style={{ height: 6, borderRadius: "var(--r-full)", background: "rgba(255,255,255,0.10)", overflow: "hidden" }}>
                <motion.div
                  style={{ height: "100%", borderRadius: "var(--r-full)", background: "linear-gradient(90deg,var(--c-yellow),var(--c-orange))" }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (progress.stars / progress.stars_to_unlock) * 100)}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Today reading stars ── */}
        {progress && (
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <span className="t-secondary text-sm font-600">今日跟读评分</span>
            <StarRating stars={Math.min(progress.stars, 3)} />
          </div>
        )}

        {/* ── Feature cards ── */}
        <div style={{ marginBottom: 8 }}>
          <div className="section-header"><span className="section-title">快速开始</span></div>
          <motion.div
            variants={container} initial="hidden" animate="show"
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}
          >
            {CARDS.map(({ to, icon, title, sub, glow, accent }) => (
              <motion.div key={to} variants={item}>
                <div
                  className="feature-card card-glow"
                  style={{ "--card-glow-color": glow } as React.CSSProperties}
                  onClick={() => navigate(to)}
                >
                  <span className="card-icon">{icon}</span>
                  <p className="card-title">{title}</p>
                  <p className="card-subtitle" style={{ color: accent }}>{sub}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

      </div>
    </div>
  );
}

function Widget({ icon, value, label, accent, variants }: { icon: string; value: string | number; label: string; accent: string; variants?: object }) {
  return (
    <motion.div variants={variants} className="widget">
      <span className="widget-icon">{icon}</span>
      <div className="widget-value" style={{ color: accent }}>{value}</div>
      <div className="widget-label">{label}</div>
    </motion.div>
  );
}
