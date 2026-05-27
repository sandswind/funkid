import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";

interface Props { onSuccess: () => void; onCancel: () => void; mode?: "verify" | "set"; }

export function PinOverlay({ onSuccess, onCancel, mode = "verify" }: Props) {
  const [pin, setPin]         = useState("");
  const [confirm, setConfirm] = useState("");
  const [step, setStep]       = useState<"enter" | "confirm">("enter");
  const [error, setError]     = useState("");
  const [shake, setShake]     = useState(false);

  const doShake = () => { setShake(true); setTimeout(() => setShake(false), 500); };

  const press = (k: string) => {
    if (k === "⌫") { setPin(p => p.slice(0, -1)); setError(""); return; }
    if (pin.length >= 4) return;
    const next = pin + k;
    setPin(next);
    if (next.length === 4) complete(next);
  };

  const complete = async (p: string) => {
    if (mode === "verify") {
      const ok = await invoke<boolean>("verify_pin", { pin: p });
      if (ok) { onSuccess(); }
      else { setError("PIN 错误，请重试"); setPin(""); doShake(); }
    } else {
      if (step === "enter") { setConfirm(p); setPin(""); setStep("confirm"); }
      else if (p === confirm) { await invoke("set_pin", { pin: p }); onSuccess(); }
      else { setError("两次输入不一致"); setPin(""); setConfirm(""); setStep("enter"); doShake(); }
    }
  };

  const title = mode === "set"
    ? (step === "enter" ? "设置 PIN 码" : "再次确认 PIN") : "家长 PIN 码";

  const KEYS = ["1","2","3","4","5","6","7","8","9","","0","⌫"];

  return (
    <div className="pin-overlay">
      <motion.div className="glass glass-strong pin-sheet"
        animate={shake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}>

        <div style={{ fontSize: 40, marginBottom: 12 }}>🔒</div>
        <h3 style={{ fontSize: "1.25rem", fontWeight: 800 }}>{title}</h3>
        <p className="text-sm t-secondary" style={{ marginTop: 4 }}>
          {mode === "set" && step === "confirm" ? "请再次输入确认" : "4 位数字密码"}
        </p>

        {/* Dots */}
        <div className="pin-dots">
          {[0,1,2,3].map(i => (
            <motion.div key={i} className={`pin-dot${i < pin.length ? " filled" : ""}`}
              animate={i < pin.length ? { scale: [1, 1.3, 1] } : { scale: 1 }}
              transition={{ duration: 0.15 }} />
          ))}
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="t-red text-sm" style={{ marginBottom: 10 }}>{error}</motion.p>
          )}
        </AnimatePresence>

        {/* Keypad */}
        <div className="pin-pad">
          {KEYS.map((k, i) => k === "" ? <div key={i} /> : (
            <button key={k} className={`btn pin-key ${k === "⌫" ? "btn-glass" : "btn-glass"}`}
              style={k === "⌫" ? { color: "var(--c-red)", fontSize: "1.3rem" } : { fontSize: "1.5rem", fontWeight: 600 }}
              onClick={() => press(k)}>
              {k}
            </button>
          ))}
        </div>

        <button className="btn btn-glass w-full" style={{ marginTop: 14 }} onClick={onCancel}>取消</button>
      </motion.div>
    </div>
  );
}
