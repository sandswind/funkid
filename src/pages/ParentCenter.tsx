import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";
import { PinOverlay } from "../components/PinOverlay";

interface DayProgress {
  date: string; stars_earned: number; coins_earned: number;
  read_minutes: number; game_minutes: number; words_looked_up: number;
}

export default function ParentCenter() {
  const { parentUnlocked, setParentUnlocked, settings, saveSettings, fetchSettings } = useAppStore();
  const [showPin, setShowPin]       = useState(!parentUnlocked);
  const [pinMode, setPinMode]       = useState<"verify" | "set">("verify");
  const [week, setWeek]             = useState<DayProgress[]>([]);
  const [local, setLocal]           = useState(settings);
  const [saved, setSaved]           = useState(false);

  useEffect(() => { if (parentUnlocked) load(); }, [parentUnlocked]);
  useEffect(() => { setLocal(settings); }, [settings]);

  const load = async () => {
    setWeek(await invoke<DayProgress[]>("progress_week"));
    fetchSettings();
  };

  const save = async () => {
    if (!local) return;
    await saveSettings(local);
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  const totalStars = week.reduce((s, d) => s + d.stars_earned, 0);
  const totalRead  = week.reduce((s, d) => s + d.read_minutes, 0);
  const totalGame  = week.reduce((s, d) => s + d.game_minutes, 0);
  const totalWords = week.reduce((s, d) => s + d.words_looked_up, 0);

  if (showPin) {
    return (
      <div className="page center" style={{ flexDirection: "column", gap: 12 }}>
        <PinOverlay mode={pinMode} onSuccess={() => { setParentUnlocked(true); setShowPin(false); load(); }}
          onCancel={() => window.history.back()} />
        <button className="btn btn-glass btn-sm" style={{ marginTop: 8 }}
          onClick={() => setPinMode(m => m === "verify" ? "set" : "verify")}>
          {pinMode === "verify" ? "首次使用？设置 PIN" : "已有 PIN 码"}
        </button>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">🔒 家长中心</h2>
          <p className="page-subtitle">Parent Center</p>
        </div>
        <button className="btn btn-glass btn-sm"
          onClick={() => { setParentUnlocked(false); setShowPin(true); }}>
          锁定
        </button>
      </div>

      <div className="page-content scroll-y" style={{ padding: "0 32px 40px", display: "flex", flexDirection: "column", gap: 24 }}>

        {/* ── Weekly stats ── */}
        <section>
          <div className="section-header"><span className="section-title">📊 本周学习报告</span></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10 }}>
            {[
              { icon: "⭐", v: totalStars, l: "星星" }, { icon: "📚", v: `${totalRead}m`, l: "朗读" },
              { icon: "🎮", v: `${totalGame}m`, l: "游戏" }, { icon: "📖", v: totalWords, l: "查词" },
            ].map(({ icon, v, l }) => (
              <div key={l} className="widget">
                <span className="widget-icon">{icon}</span>
                <div className="widget-value">{v}</div>
                <div className="widget-label">{l}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Heatmap ── */}
        <section>
          <div className="section-header"><span className="section-title">每日热力图</span></div>
          <div className="heatmap">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date(Date.now() - (6 - i) * 86400000);
              const ds = d.toISOString().split("T")[0];
              const data = week.find(w => w.date === ds);
              const active = !!(data?.stars_earned || data?.read_minutes);
              return (
                <div key={i} className={`heat-day${active ? " active" : ""}`} title={ds}>
                  <span>{d.getMonth() + 1}/{d.getDate()}</span>
                  {active && <span>⭐</span>}
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Settings ── */}
        {local && (
          <section>
            <div className="section-header"><span className="section-title">⚙️ 管控设置</span></div>

            <div className="list-group">
              {/* Child name */}
              <div className="list-row">
                <span className="list-row-label">孩子名字</span>
                <input className="input" style={{ width: 160, padding: "6px 12px", fontSize: "0.9rem" }}
                  value={local.child_name} onChange={e => setLocal({ ...local, child_name: e.target.value })} />
              </div>

              {/* Daily game limit */}
              <div className="list-row" style={{ flexWrap: "wrap", gap: 10 }}>
                <span className="list-row-label">每日游戏上限</span>
                <div style={{ display: "flex", gap: 6 }}>
                  {[15, 30, 60, 0].map(v => (
                    <button key={v} className={`btn btn-sm ${local.game_limit_min === v ? "btn-tonal active" : "btn-glass"}`}
                      onClick={() => setLocal({ ...local, game_limit_min: v })}>
                      {v === 0 ? "不限" : `${v}分`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stars to unlock */}
              <div className="list-row" style={{ flexWrap: "wrap", gap: 10 }}>
                <span className="list-row-label">解锁需要星星数</span>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={0} max={30} value={local.stars_to_unlock}
                    onChange={e => setLocal({ ...local, stars_to_unlock: +e.target.value })}
                    style={{ width: 120, accentColor: "var(--c-accent)" }} />
                  <span className="font-700 t-yellow">{local.stars_to_unlock} ⭐</span>
                </div>
              </div>

              {/* Eye care */}
              <div className="list-row">
                <div>
                  <p className="list-row-label">护眼提醒</p>
                  <p className="text-xs t-secondary">使用满 30 分钟后休息 1 分钟</p>
                </div>
                <button
                  className={`btn btn-sm ${local.eye_care_on ? "btn-tonal active" : "btn-glass"}`}
                  onClick={() => setLocal({ ...local, eye_care_on: !local.eye_care_on })}>
                  {local.eye_care_on ? "✅ 开启" : "○ 关闭"}
                </button>
              </div>
            </div>

            <motion.button className="btn btn-primary" style={{ marginTop: 16, minWidth: 160 }}
              onClick={save} whileTap={{ scale: 0.97 }}>
              {saved ? "✅ 已保存" : "💾 保存设置"}
            </motion.button>
          </section>
        )}

        {/* ── Change PIN ── */}
        <section>
          <div className="section-header"><span className="section-title">🔑 安全</span></div>
          <div className="list-group">
            <div className="list-row" style={{ cursor: "pointer" }}
              onClick={() => { setPinMode("set"); setShowPin(true); }}>
              <span className="list-row-label">修改家长 PIN 码</span>
              <span className="t-secondary">›</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
