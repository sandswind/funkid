# FunEng Buddy 趣学英语小精灵 🦉

A fully **offline** English learning desktop app for children aged 6–12, built with **Tauri + React + Python sidecar**.

> "听得清、读得准、查得快、玩得嗨"

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI | React 18 + TypeScript + Vite |
| Desktop shell | Tauri 2 (Rust) |
| ML inference | Python sidecar (Coqui TTS + Vosk ASR) |
| Storage | SQLite via rusqlite |

## Project Structure

```
funkid/
├── src-tauri/          # Rust / Tauri backend
│   ├── src/
│   │   ├── main.rs         # Tauri app entry
│   │   ├── commands.rs     # All Tauri invoke commands
│   │   ├── db.rs           # SQLite helpers
│   │   ├── sidecar.rs      # Python sidecar process management
│   │   └── audio.rs        # Audio playback + tts_word_tick emitter
│   ├── Cargo.toml
│   └── tauri.conf.json
├── src/                # React frontend
│   ├── main.tsx
│   ├── App.tsx
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── ReadAloud.tsx
│   │   ├── ReadAfterMe.tsx
│   │   ├── Dictionary.tsx
│   │   ├── Playground.tsx
│   │   └── ParentCenter.tsx
│   ├── components/
│   │   ├── Olie.tsx            # Mascot component
│   │   ├── KaraokeText.tsx     # Word-by-word highlight
│   │   ├── StarRating.tsx
│   │   ├── CoinBadge.tsx
│   │   └── EyeCareOverlay.tsx
│   ├── store/
│   │   └── useAppStore.ts      # Zustand global store
│   ├── hooks/
│   │   └── useTauriEvents.ts
│   └── styles/
│       └── global.css
├── sidecar/            # Python ML sidecar
│   ├── main.py             # JSON-line protocol server
│   ├── tts_engine.py       # Coqui TTS wrapper
│   ├── asr_engine.py       # Vosk ASR wrapper
│   └── requirements.txt
└── assets/             # Bundled read-only assets
    ├── vocab/          # grade1-6.json word banks
    ├── lessons/        # grade1-6 lesson JSONs
    ├── riddles/        # riddles.json
    └── images/         # SVG illustrations
```

## Development

```bash
# Install JS deps
npm install

# Install Python sidecar deps
pip install -r sidecar/requirements.txt

# Run in dev mode
npm run tauri dev
```

## Build

```bash
npm run tauri build
```

Estimated installer size: ~200–350 MB (Tauri ~15 MB + Python runtime ~80 MB + Coqui model ~100 MB + Vosk model ~50 MB + assets).

## Platform Support

- Windows 10+
- macOS 12+
