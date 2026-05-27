import { useEffect } from "react";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { useAppStore } from "../store/useAppStore";

export interface WordTickPayload {
  word_index: number;
  word: string;
}

/** Subscribe to tts_word_tick events and call the callback. */
export function useWordTick(cb: (payload: WordTickPayload) => void) {
  useEffect(() => {
    let unlisten: UnlistenFn | undefined;
    listen<WordTickPayload>("tts_word_tick", (event) => {
      cb(event.payload);
    }).then((fn) => { unlisten = fn; });
    return () => { unlisten?.(); };
  }, [cb]);
}

/** Subscribe to eye_care_trigger and show the overlay. */
export function useEyeCare() {
  const setVisible = useAppStore((s) => s.setEyeCareVisible);
  useEffect(() => {
    let unlisten: UnlistenFn | undefined;
    listen("eye_care_trigger", () => setVisible(true))
      .then((fn) => { unlisten = fn; });
    return () => { unlisten?.(); };
  }, [setVisible]);
}

/** Subscribe to game_unlock events. */
export function useGameUnlock(cb: (unlocked: boolean) => void) {
  useEffect(() => {
    let unlisten: UnlistenFn | undefined;
    listen<{ unlocked: boolean }>("game_unlock", (event) => {
      cb(event.payload.unlocked);
    }).then((fn) => { unlisten = fn; });
    return () => { unlisten?.(); };
  }, [cb]);
}
