import { useEffect } from "react";
import { Routes, Route, NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { useAppStore } from "./store/useAppStore";
import { useEyeCare } from "./hooks/useTauriEvents";
import { EyeCareOverlay } from "./components/EyeCareOverlay";
import { CoinBadge } from "./components/CoinBadge";

import Home         from "./pages/Home";
import ReadAloud    from "./pages/ReadAloud";
import ReadAfterMe  from "./pages/ReadAfterMe";
import Dictionary   from "./pages/Dictionary";
import Playground   from "./pages/Playground";
import ParentCenter from "./pages/ParentCenter";

function EyeCareListener() { useEyeCare(); return null; }

const TABS = [
  { to: "/",       icon: "🏠", label: "首页"   },
  { to: "/read",   icon: "🔊", label: "朗读"   },
  { to: "/speak",  icon: "🎤", label: "跟读"   },
  { to: "/dict",   icon: "📖", label: "字典"   },
  { to: "/play",   icon: "🎮", label: "游戏"   },
  { to: "/parent", icon: "🔒", label: "家长"   },
];

export default function App() {
  const { fetchProgress, fetchSettings, progress } = useAppStore();

  useEffect(() => {
    fetchProgress();
    fetchSettings();
    const t = setInterval(fetchProgress, 30_000);
    return () => clearInterval(t);
  }, [fetchProgress, fetchSettings]);

  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%" }}>
      <EyeCareListener />

      {/* ── Page area ── */}
      <main style={{ flex: 1, overflow: "hidden", position: "relative" }}>
        <Routes>
          <Route path="/"       element={<Home />} />
          <Route path="/read"   element={<ReadAloud />} />
          <Route path="/speak"  element={<ReadAfterMe />} />
          <Route path="/dict"   element={<Dictionary />} />
          <Route path="/play"   element={<Playground />} />
          <Route path="/parent" element={<ParentCenter />} />
        </Routes>
      </main>

      {/* ── Tab bar ── */}
      <nav className="tab-bar">
        {TABS.map(({ to, icon, label }) => (
          <NavLink key={to} to={to} end={to === "/"} style={{ textDecoration: "none", display: "contents" }}>
            {({ isActive }) => (
              <button className={`tab-item${isActive ? " active" : ""}`}>
                <motion.span
                  className="tab-icon"
                  animate={isActive ? { scale: 1.15, y: -1 } : { scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 400, damping: 22 }}
                >
                  {icon}
                </motion.span>
                <span>{label}</span>
              </button>
            )}
          </NavLink>
        ))}

        {/* Coin badge floats at far right */}
        {progress && (
          <div style={{ display: "flex", alignItems: "center", paddingLeft: 8, paddingRight: 4, flexShrink: 0 }}>
            <CoinBadge coins={progress.coins_balance} />
          </div>
        )}
      </nav>

      <EyeCareOverlay />
    </div>
  );
}
