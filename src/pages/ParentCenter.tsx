import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store/useAppStore";
import { PinOverlay } from "../components/PinOverlay";

interface DayProgress {
  date: string;
  stars_earned: number;
  coins_earned: number;
  read_minutes: number;
  game_minutes: number;
  words_looked_up: number;
}

interface TopWord { word: string; cnt: number; }

export default function ParentCenter() {
  const { parentUnlocked, setParentUnlocked, settings, saveSettings, fetchSettings } = useAppStore();
  const [showPin, setShowPin]   = useState(!parentUnlocked);
  const [pinMode, setPinMode]   = useState<"verify" | "set">("verify");
  const [week, setWeek]         = useState<DayProgress[]>([]);
  const [topWords, setTopWords] = useState<TopWord[]>([]);
  const [localSettings, setLocalSettings] = useState(settings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (parentUnlocked) loadData();
  }, [parentUnlocked]);

  useEffect(() => { setLocalSettings(settings); }, [settings]);

  const loadData = async () => {
    const w = await invoke<DayProgress[]>("progress_week");
    setWeek(w);
    fetchSettings();
    // Top 5 words from dict_log – for scaffold, we show from vocab book
    // In production this calls a dedicated command
  };

  const handlePinSuccess = () => {
    setParentUnlocked(true);
    setShowPin(false);
    loadData();
  };

  const handleSave = async () => {
    if (!localSettings) return;
    await saveSettings(localSettings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (showPin) {
    return (
      <div className="page center">
        <h2 style={{ fontSize: "1.8rem", fontWeight: 900, marginBottom: 20 }}>🔒 家长中心</h2>
        <PinOverlay
          mode={pinMode}
          onSuccess={handlePinSuccess}
          onCancel={() => window.history.back()}
        />
        <button
          className="btn btn-glass"
          style={{ marginTop: 16 }}
          onClick={() => setPinMode(pinMode === "verify" ? "set" : "verify")}
        >
          {pinMode === "verify" ? "首次设置 PIN 码" : "已有 PIN 码"}
        </button>
      </div>
    );
  }

  const totalStars   = week.reduce((s, d) => s + d.stars_earned, 0);
  const totalRead    = week.reduce((s, d) => s + d.read_minutes, 0);
  const totalGame    = week.reduce((s, d) => s + d.game_minutes, 0);
  const totalWords   = week.reduce((s, d) => s + d.words_looked_up, 0);

  return (
    <div className="page scroll-y" style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
        <h2 style={{ fontSize: "1.8rem", fontWeight: 900 }}>🔒 家长中心</h2>
        <button className="btn btn-glass" onClick={() => { setParentUnlocked(false); setShowPin(true); }}>
          锁定
        </button>
      </div>

      {/* Weekly summary */}
      <div className="glass" style={{ padding: 24, marginBottom: 24 }}>
        <h3 style={{ fontWeight: 800, marginBottom: 16, fontSize: "1.2rem" }}>📊 本周学习报告</h3>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <Stat icon="⭐" label="获得星星" value={totalStars} />
          <Stat icon="📚" label="朗读时长" value={`${totalRead} 分钟`} />
          <Stat icon="🎮" label="游戏时长" value={`${totalGame} 分钟`} />
          <Stat icon="📖" label="查词次数" value={totalWords} />
        </div>

        {/* Heatmap */}
        <div style={{ marginTop: 20 }}>
          <p style={{ fontSize: "0.85rem", opacity: 0.75, marginBottom: 8 }}>每日学习热力图（近 7 天）</p>
          <div className="heatmap">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date(Date.now() - (6 - i) * 86400000);
              const dateStr = d.toISOString().split("T")[0];
              const dayData = week.find((w) => w.date === dateStr);
              const active  = !!(dayData?.stars_earned || dayData?.read_minutes);
              return (
                <div key={i} className={`heat-day${active ? " active" : ""}`} title={dateStr}>
                  {d.getMonth() + 1}/{d.getDate()}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Settings */}
      {localSettings && (
        <div className="glass" style={{ padding: 24, marginBottom: 24 }}>
          <h3 style={{ fontWeight: 800, marginBottom: 16, fontSize: "1.2rem" }}>⚙️ 管控设置</h3>

          <SettingRow label="孩子名字">
            <input
              value={localSettings.child_name}
              onChange={(e) => setLocalSettings({ ...localSettings, child_name: e.target.value })}
              style={{ background: "var(--glass-bg)", border: "1px solid var(--glass-border)", borderRadius: 8, padding: "8px 12px", color: "white", fontFamily: "var(--font-en)", width: 200 }}
            />
          </SettingRow>

          <SettingRow label="每日游戏上限（分钟）">
            {[15, 30, 60, 0].map((v) => (
              <button
                key={v}
                className={`btn ${localSettings.game_limit_min === v ? "btn-primary" : "btn-glass"}`}
                style={{ padding: "6px 14px", minHeight: "auto" }}
                onClick={() => setLocalSettings({ ...localSettings, game_limit_min: v })}
              >
                {v === 0 ? "不限" : `${v} 分`}
              </button>
            ))}
          </SettingRow>

          <SettingRow label="解锁游戏需要星星数">
            <input
              type="range" min={0} max={30}
              value={localSettings.stars_to_unlock}
              onChange={(e) => setLocalSettings({ ...localSettings, stars_to_unlock: +e.target.value })}
              style={{ width: 150 }}
            />
            <span style={{ fontWeight: 700, marginLeft: 8 }}>{localSettings.stars_to_unlock} 颗</span>
          </SettingRow>

          <SettingRow label="护眼提醒（30 分钟）">
            <button
              className={`btn ${localSettings.eye_care_on ? "btn-primary" : "btn-glass"}`}
              style={{ padding: "6px 18px", minHeight: "auto" }}
              onClick={() => setLocalSettings({ ...localSettings, eye_care_on: !localSettings.eye_care_on })}
            >
              {localSettings.eye_care_on ? "✅ 开启" : "⭕ 关闭"}
            </button>
          </SettingRow>

          <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={handleSave}>
            {saved ? "✅ 已保存！" : "💾 保存设置"}
          </button>
        </div>
      )}

      {/* Change PIN */}
      <div className="glass" style={{ padding: 20 }}>
        <h3 style={{ fontWeight: 800, marginBottom: 12 }}>🔑 修改 PIN 码</h3>
        <button className="btn btn-glass" onClick={() => { setPinMode("set"); setShowPin(true); }}>
          修改家长 PIN 码
        </button>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: string; label: string; value: string | number }) {
  return (
    <div>
      <p style={{ fontSize: "0.8rem", opacity: 0.75, marginBottom: 2 }}>{label}</p>
      <p style={{ fontWeight: 800, fontSize: "1.3rem" }}>{icon} {value}</p>
    </div>
  );
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
      <span style={{ minWidth: 180, opacity: 0.85 }}>{label}</span>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{children}</div>
    </div>
  );
}
