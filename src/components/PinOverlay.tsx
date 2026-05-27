import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { motion, AnimatePresence } from "framer-motion";

interface PinOverlayProps {
  onSuccess: () => void;
  onCancel: () => void;
  mode?: "verify" | "set";
}

export function PinOverlay({ onSuccess, onCancel, mode = "verify" }: PinOverlayProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [step, setStep] = useState<"enter" | "confirm">("enter");

  const press = (key: string) => {
    if (key === "del") { setPin((p) => p.slice(0, -1)); setError(""); return; }
    if (pin.length >= 4) return;
    const next = pin + key;
    setPin(next);
    if (next.length === 4) handleComplete(next);
  };

  const handleComplete = async (p: string) => {
    if (mode === "verify") {
      const ok = await invoke<boolean>("verify_pin", { pin: p });
      if (ok) { onSuccess(); }
      else { setError("PIN 错误，请重试"); setPin(""); }
    } else {
      // set mode
      if (step === "enter") { setConfirmPin(p); setPin(""); setStep("confirm"); }
      else {
        if (p === confirmPin) {
          await invoke("set_pin", { pin: p });
          onSuccess();
        } else {
          setError("两次 PIN 不一致，请重新输入");
          setPin(""); setConfirmPin(""); setStep("enter");
        }
      }
    }
  };

  const title = mode === "set"
    ? (step === "enter" ? "设置家长 PIN 码" : "请再次输入 PIN 码")
    : "请输入家长 PIN 码";

  return (
    <div className="pin-overlay">
      <div className="glass pin-box">
        <div style={{ fontSize: 40, marginBottom: 8 }}>🔒</div>
        <h3 style={{ fontSize: "1.3rem", fontWeight: 800 }}>{title}</h3>
        <div className="pin-dots">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`pin-dot${i < pin.length ? " filled" : ""}`} />
          ))}
        </div>
        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={{ color: "var(--coral)", marginBottom: 12, fontSize: "0.9rem" }}
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
        <div className="pin-pad">
          {["1","2","3","4","5","6","7","8","9","del","0","✓"].map((k) => (
            <button
              key={k}
              className={`btn pin-key ${k === "del" ? "btn-glass" : "btn-primary"}`}
              onClick={() => { if (k === "✓") {} else press(k === "del" ? "del" : k); }}
              disabled={k === "✓"}
              style={k === "del" ? { background: "var(--glass-bg)", color: "var(--coral)" } : undefined}
            >
              {k}
            </button>
          ))}
        </div>
        <button className="btn btn-glass" style={{ marginTop: 16, width: "100%" }} onClick={onCancel}>
          取消
        </button>
      </div>
    </div>
  );
}
