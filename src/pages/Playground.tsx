import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";
import { Olie } from "../components/Olie";
import WhackAMole  from "./games/WhackAMole";
import MatchMatch  from "./games/MatchMatch";
import SpellingBee from "./games/SpellingBee";
import DailyRiddle from "./games/DailyRiddle";

type GameId = "whack" | "match" | "spell" | "riddle" | null;

const GAMES = [
  { id: "whack",  icon: "🔨", title: "打地鼠",   sub: "Word Whack-a-Mole", glow: "rgba(255,69,58,0.35)",  accent: "#ff453a" },
  { id: "match",  icon: "🎴", title: "连连看",   sub: "Match Match",        glow: "rgba(79,142,247,0.35)", accent: "#4f8ef7" },
  { id: "spell",  icon: "🚀", title: "拼写挑战", sub: "Spelling Bee",       glow: "rgba(191,90,242,0.35)", accent: "#bf5af2" },
  { id: "riddle", icon: "🧩", title: "每日谜语", sub: "Daily Riddle",       glow: "rgba(255,159,10,0.35)", accent: "#ff9f0a" },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const card = { hidden: { opacity: 0, scale: 0.9 }, show: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 320, damping: 24 } } };

export default function Playground() {
  const progress = useAppStore((s) => s.progress);
  const settings = useAppStore((s) => s.settings);
  const [active, setActive] = useState<GameId>(null);

  if (active === "whack")  return <WhackAMole  onExit={() => setActive(null)} />;
  if (active === "match")  return <MatchMatch   onExit={() => setActive(null)} />;
  if (active === "spell")  return <SpellingBee  onExit={() => setActive(null)} />;
  if (active === "riddle") return <DailyRiddle  onExit={() => setActive(null)} />;

  const unlocked   = progress?.game_unlocked ?? false;
  const limitMin   = settings?.game_limit_min ?? 30;
  const gameMin    = progress?.game_minutes ?? 0;
  const timeFull   = limitMin > 0 && gameMin >= limitMin;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">🎮 游乐园</h2>
          <p className="page-subtitle">Playground</p>
        </div>
        <Olie mood={unlocked ? "happy" : "idle"} size={52} />
      </div>

      <div className="page-content scroll-y" style={{ padding: "0 32px 32px", display: "flex", flexDirection: "column", gap: 20 }}>

        {/* Unlock gate banner */}
        <AnimatePresence>
          {!unlocked && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              className="glass" style={{ padding: "16px 20px", borderLeft: "3px solid var(--c-red)" }}>
              <p style={{ fontWeight: 700, marginBottom: 6 }}>🔒 游戏还未解锁</p>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span className="text-sm t-secondary">今日进度</span>
                <span className="text-sm font-700 t-yellow">
                  {progress?.stars ?? 0} / {progress?.stars_to_unlock ?? 10} ⭐
                </span>
              </div>
              <div style={{ height: 5, borderRadius: "var(--r-full)", background: "rgba(255,255,255,0.10)" }}>
                <motion.div style={{ height: "100%", borderRadius: "var(--r-full)",
                  background: "linear-gradient(90deg, var(--c-yellow), var(--c-orange))" }}
                  animate={{ width: `${Math.min(100, ((progress?.stars ?? 0) / (progress?.stars_to_unlock ?? 10)) * 100)}%` }}
                  transition={{ duration: 0.7, ease: "easeOut" }} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Time used bar */}
        {progress && limitMin > 0 && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span className="text-sm t-secondary">⏱ 今日游戏时长</span>
              <span className={`text-sm font-700 ${timeFull ? "t-red" : "t-secondary"}`}>
                {gameMin} / {limitMin} 分钟
              </span>
            </div>
            <div style={{ height: 5, borderRadius: "var(--r-full)", background: "rgba(255,255,255,0.10)" }}>
              <div style={{ height: "100%", borderRadius: "var(--r-full)", width: `${Math.min(100, (gameMin / limitMin) * 100)}%`,
                background: timeFull ? "var(--c-red)" : "var(--c-accent)", transition: "width 0.6s ease" }} />
            </div>
            {timeFull && <p className="text-xs t-red" style={{ marginTop: 6 }}>今天游戏时间用完啦 🌙</p>}
          </div>
        )}

        {/* Game grid */}
        <motion.div variants={container} initial="hidden" animate="show"
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {GAMES.map(({ id, icon, title, sub, glow, accent }) => {
            const disabled = !unlocked || timeFull;
            return (
              <motion.div key={id} variants={card}>
                <div
                  className="feature-card card-glow"
                  style={{
                    "--card-glow-color": glow,
                    opacity: disabled ? 0.45 : 1,
                    cursor: disabled ? "not-allowed" : "pointer",
                  } as React.CSSProperties}
                  onClick={() => !disabled && setActive(id as GameId)}
                >
                  <span className="card-icon">{icon}</span>
                  <p className="card-title">{title}</p>
                  <p className="card-subtitle" style={{ color: accent }}>{sub}</p>
                  {disabled && <p className="text-xs" style={{ color: "var(--c-red)", marginTop: 6 }}>🔒 锁定</p>}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}
