import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";
import { Olie } from "../components/Olie";
import WhackAMole from "./games/WhackAMole";
import MatchMatch from "./games/MatchMatch";
import SpellingBee from "./games/SpellingBee";
import DailyRiddle from "./games/DailyRiddle";

type GameId = "whack" | "match" | "spell" | "riddle" | null;

const GAMES = [
  { id: "whack",  icon: "🔨", title: "打地鼠",    desc: "Word Whack-a-Mole",  cost: 0  },
  { id: "match",  icon: "🎴", title: "单词连连看",  desc: "Match Match",        cost: 0  },
  { id: "spell",  icon: "🚀", title: "拼写挑战",   desc: "Spelling Bee",       cost: 0  },
  { id: "riddle", icon: "🧩", title: "每日谜语",   desc: "Daily Riddle",       cost: 0  },
];

export default function Playground() {
  const progress = useAppStore((s) => s.progress);
  const [activeGame, setActiveGame] = useState<GameId>(null);

  const unlocked = progress?.game_unlocked ?? false;

  if (activeGame === "whack")  return <WhackAMole  onExit={() => setActiveGame(null)} />;
  if (activeGame === "match")  return <MatchMatch   onExit={() => setActiveGame(null)} />;
  if (activeGame === "spell")  return <SpellingBee  onExit={() => setActiveGame(null)} />;
  if (activeGame === "riddle") return <DailyRiddle  onExit={() => setActiveGame(null)} />;

  return (
    <div className="page" style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ fontSize: "1.8rem", fontWeight: 900 }}>🎮 游乐园</h2>
        <Olie mood="happy" size={52} />
      </div>

      {!unlocked && (
        <motion.div
          className="glass"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{ padding: 20, marginBottom: 24, borderLeft: "3px solid var(--coral)" }}
        >
          <p style={{ fontWeight: 700 }}>🔒 游戏还没解锁！</p>
          <p style={{ opacity: 0.75, marginTop: 4 }}>
            今天还需 <b style={{ color: "var(--gold)" }}>
              {(progress?.stars_to_unlock ?? 10) - (progress?.stars ?? 0)}
            </b> 颗跟读星才能解锁游戏 ⭐
          </p>
        </motion.div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 20 }}>
        {GAMES.map(({ id, icon, title, desc }) => (
          <motion.div
            key={id}
            className="glass"
            style={{
              padding: 28, cursor: unlocked ? "pointer" : "not-allowed",
              opacity: unlocked ? 1 : 0.5, textAlign: "center",
            }}
            whileHover={unlocked ? { scale: 1.05, y: -4 } : {}}
            whileTap={unlocked ? { scale: 0.97 } : {}}
            onClick={() => unlocked && setActiveGame(id as GameId)}
          >
            <div style={{ fontSize: 56, marginBottom: 12 }}>{icon}</div>
            <p style={{ fontWeight: 800, fontSize: "1.1rem" }}>{title}</p>
            <p style={{ opacity: 0.7, fontSize: "0.85rem", marginTop: 4 }}>{desc}</p>
            {!unlocked && <p style={{ marginTop: 8, fontSize: "0.75rem", color: "var(--coral)" }}>🔒 锁定</p>}
          </motion.div>
        ))}
      </div>

      {/* Game time tracker */}
      {progress && (
        <div style={{ marginTop: 24, display: "flex", alignItems: "center", gap: 8, opacity: 0.75 }}>
          <span>⏱️ 今日游戏时长：</span>
          <b>{progress.game_minutes}</b> 分钟
          {progress.game_minutes >= (useAppStore.getState().settings?.game_limit_min ?? 30) && (
            <span style={{ color: "var(--coral)", fontWeight: 700, marginLeft: 8 }}>今天游戏时间用完啦 🌙</span>
          )}
        </div>
      )}
    </div>
  );
}
