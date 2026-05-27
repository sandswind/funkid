import { useEffect } from "react";
import { Routes, Route, NavLink, useNavigate } from "react-router-dom";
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

// Activate eye-care listener at app level
function EyeCareListener() { useEyeCare(); return null; }

const NAV_ITEMS = [
  { to: "/",          icon: "🏠", label: "首页" },
  { to: "/read",      icon: "🔊", label: "朗读" },
  { to: "/speak",     icon: "🎤", label: "跟读" },
  { to: "/dict",      icon: "📖", label: "字典" },
  { to: "/play",      icon: "🎮", label: "游戏" },
  { to: "/parent",    icon: "🔒", label: "家长" },
];

export default function App() {
  const { fetchProgress, fetchSettings, progress } = useAppStore();

  useEffect(() => {
    fetchProgress();
    fetchSettings();
    const timer = setInterval(fetchProgress, 30_000);
    return () => clearInterval(timer);
  }, [fetchProgress, fetchSettings]);

  return (
    <div style={{ display: "flex", width: "100%", height: "100%" }}>
      <EyeCareListener />

      {/* ── Sidebar navigation ── */}
      <nav className="glass sidebar">
        <div className="anim-float" style={{ fontSize: 36, marginBottom: 8 }}>🦉</div>
        {NAV_ITEMS.map(({ to, icon, label }) => (
          <NavLink key={to} to={to} end={to === "/"} style={{ textDecoration: "none" }}>
            {({ isActive }) => (
              <button className={`nav-btn${isActive ? " active" : ""}`} title={label}>
                {icon}
              </button>
            )}
          </NavLink>
        ))}
        <div style={{ flexGrow: 1 }} />
        {progress && <CoinBadge coins={progress.coins_balance} />}
      </nav>

      {/* ── Main content ── */}
      <main style={{ flex: 1, overflow: "hidden", position: "relative" }}>
        <Routes>
          <Route path="/"        element={<Home />} />
          <Route path="/read"    element={<ReadAloud />} />
          <Route path="/speak"   element={<ReadAfterMe />} />
          <Route path="/dict"    element={<Dictionary />} />
          <Route path="/play"    element={<Playground />} />
          <Route path="/parent"  element={<ParentCenter />} />
        </Routes>
      </main>

      <EyeCareOverlay />
    </div>
  );
}
