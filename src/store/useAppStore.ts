import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface TodayProgress {
  stars: number;
  coins_balance: number;
  game_minutes: number;
  read_minutes: number;
  words_looked_up: number;
  streak_days: number;
  game_unlocked: boolean;
  stars_to_unlock: number;
}

export interface Settings {
  child_name: string;
  tts_voice: string;
  tts_speed: number;
  game_limit_min: number;
  stars_to_unlock: number;
  eye_care_on: boolean;
}

export interface VocabWord {
  word: string;
  added_at: string;
  mastered: boolean;
  review_count: number;
}

// ── Store ─────────────────────────────────────────────────────────────────────

interface AppStore {
  progress: TodayProgress | null;
  settings: Settings | null;
  vocab: VocabWord[];
  eyeCareVisible: boolean;
  parentUnlocked: boolean;

  fetchProgress: () => Promise<void>;
  fetchSettings: () => Promise<void>;
  fetchVocab: () => Promise<void>;
  saveSettings: (s: Settings) => Promise<void>;
  setEyeCareVisible: (v: boolean) => void;
  setParentUnlocked: (v: boolean) => void;
  addToVocab: (word: string) => Promise<void>;
}

export const useAppStore = create<AppStore>((set, get) => ({
  progress: null,
  settings: null,
  vocab: [],
  eyeCareVisible: false,
  parentUnlocked: false,

  fetchProgress: async () => {
    const progress = await invoke<TodayProgress>("progress_today");
    set({ progress });
  },

  fetchSettings: async () => {
    const settings = await invoke<Settings>("settings_get");
    set({ settings });
  },

  fetchVocab: async () => {
    const vocab = await invoke<VocabWord[]>("vocab_list");
    set({ vocab });
  },

  saveSettings: async (s: Settings) => {
    await invoke("settings_save", { settings: s });
    set({ settings: s });
  },

  setEyeCareVisible: (v) => set({ eyeCareVisible: v }),
  setParentUnlocked: (v) => set({ parentUnlocked: v }),

  addToVocab: async (word: string) => {
    await invoke("vocab_add", { word });
    get().fetchVocab();
  },
}));
