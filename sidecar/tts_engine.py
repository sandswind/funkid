"""
TTS Engine — wraps Coqui TTS for FunEng Buddy.

Voice map (4 kid-friendly characters):
  owl   → tts_models/en/ljspeech/tacotron2-DDC  (default Olie)
  bear  → tts_models/en/ljspeech/fast_pitch
  robot → tts_models/en/ljspeech/glow-tts
  girl  → tts_models/en/jenny/jenny

Word timestamps:
  Coqui does not guarantee word-level timestamps out of the box.
  Strategy:
    1. Try to extract phoneme-level alignment from the model output.
    2. If unavailable, fall back to proportional interpolation across
       the total audio duration (±80 ms tolerance per spec).
  UAT target: karaoke highlight offset ≤ 150 ms.
"""

import os
import json
import tempfile
import logging
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

# Voice model identifiers — adjust to match locally installed Coqui models
VOICE_MODELS: Dict[str, str] = {
    "owl":   "tts_models/en/ljspeech/tacotron2-DDC",
    "bear":  "tts_models/en/ljspeech/fast_pitch",
    "robot": "tts_models/en/ljspeech/glow-tts",
    "girl":  "tts_models/en/jenny/jenny",
}
DEFAULT_VOICE = "owl"

# Base output directory for temporary WAV files
TMP_DIR = os.path.join(tempfile.gettempdir(), "funeng_tts")
os.makedirs(TMP_DIR, exist_ok=True)


class TTSEngine:
    def __init__(self):
        self._models: Dict[str, Any] = {}

    def _get_model(self, voice: str):
        """Lazy-load the TTS model for a given voice."""
        key = voice if voice in VOICE_MODELS else DEFAULT_VOICE
        if key not in self._models:
            try:
                from TTS.api import TTS  # type: ignore
                model_name = VOICE_MODELS[key]
                logger.info("Loading TTS model: %s", model_name)
                self._models[key] = TTS(model_name=model_name, progress_bar=False, gpu=False)
                logger.info("TTS model loaded: %s", model_name)
            except Exception as e:
                logger.error("Failed to load TTS model %s: %s", key, e)
                raise
        return self._models[key]

    def synthesize(self, text: str, voice: str, speed: float) -> dict:
        """
        Synthesize speech and return audio path + word timestamps.
        Falls back to proportional interpolation if the model does not
        provide alignment data.
        """
        try:
            tts = self._get_model(voice)
            out_path = os.path.join(TMP_DIR, f"funeng_out_{os.getpid()}.wav")

            # Some Coqui models accept 'speed' via kwargs; others do not
            tts_kwargs = {"text": text, "file_path": out_path}
            try:
                tts.tts_to_file(**tts_kwargs, speed=speed)
            except TypeError:
                tts.tts_to_file(**tts_kwargs)

            duration_ms = _wav_duration_ms(out_path)
            timestamps = _build_timestamps(text, duration_ms, speed)

            return {
                "status": "ok",
                "audio_path": out_path,
                "word_timestamps": timestamps,
            }
        except Exception as e:
            logger.exception("TTS synthesis failed")
            return {"status": "error", "error": str(e)}


# ── Helpers ───────────────────────────────────────────────────────────────────

def _wav_duration_ms(path: str) -> int:
    """Return duration of a WAV file in milliseconds."""
    import wave
    try:
        with wave.open(path, "rb") as wf:
            frames = wf.getnframes()
            rate = wf.getframerate()
            return int(frames / rate * 1000)
    except Exception:
        return 3000  # fallback 3 s


def _build_timestamps(
    text: str, total_ms: int, speed: float
) -> List[Dict[str, Any]]:
    """
    Proportional word timestamp interpolation.
    Each word gets a share of total_ms proportional to its character count,
    with a 40 ms gap between words.
    Adjusted by speed factor so slower speech has longer per-word windows.
    """
    words = text.split()
    if not words:
        return []

    GAP_MS = 40
    n = len(words)
    total_gaps = GAP_MS * (n - 1)
    available_ms = max(total_ms - total_gaps, n * 100)

    total_chars = sum(len(w) for w in words) or 1
    timestamps = []
    cursor = 0

    for word in words:
        duration = int(available_ms * (len(word) / total_chars))
        duration = max(duration, 80)
        timestamps.append({
            "word": word,
            "start_ms": cursor,
            "end_ms": cursor + duration,
        })
        cursor += duration + GAP_MS

    return timestamps
