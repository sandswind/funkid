"""
ASR Engine — wraps Vosk for FunEng Buddy.

Returns word-level recognition results with confidence scores.
Model path: assets/voices/vosk-model-en-small/
"""

import os
import json
import wave
import logging
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

# Adjust this path to where the Vosk model is bundled in the app
VOSK_MODEL_PATH = os.environ.get(
    "FUNENG_VOSK_MODEL",
    os.path.join(os.path.dirname(__file__), "..", "assets", "voices", "vosk-model-en-small"),
)


class ASREngine:
    def __init__(self):
        self._model = None

    def _get_model(self):
        if self._model is None:
            try:
                from vosk import Model, KaldiRecognizer, SetLogLevel  # type: ignore
                SetLogLevel(-1)
                if not os.path.isdir(VOSK_MODEL_PATH):
                    raise FileNotFoundError(
                        f"Vosk model not found at: {VOSK_MODEL_PATH}\n"
                        "Download from https://alphacephei.com/vosk/models "
                        "and place at assets/voices/vosk-model-en-small/"
                    )
                self._model = Model(VOSK_MODEL_PATH)
                logger.info("Vosk model loaded from %s", VOSK_MODEL_PATH)
            except Exception as e:
                logger.error("Failed to load Vosk model: %s", e)
                raise
        return self._model

    def recognize(self, audio_path: str) -> dict:
        """
        Recognize words in a WAV file.
        Returns:
          {
            "status": "ok",
            "words": [{"word": str, "score": float, "start_ms": int, "end_ms": int}]
          }
        """
        try:
            model = self._get_model()
            from vosk import KaldiRecognizer  # type: ignore

            with wave.open(audio_path, "rb") as wf:
                if wf.getnchannels() != 1 or wf.getsampwidth() != 2:
                    return {
                        "status": "error",
                        "error": "Audio must be mono 16-bit WAV",
                    }
                sample_rate = wf.getframerate()
                rec = KaldiRecognizer(model, sample_rate)
                rec.SetWords(True)  # enable word-level timestamps

                while True:
                    data = wf.readframes(4000)
                    if not data:
                        break
                    rec.AcceptWaveform(data)

                final = json.loads(rec.FinalResult())

            words = _parse_vosk_result(final)
            return {"status": "ok", "words": words}

        except FileNotFoundError as e:
            return {"status": "error", "error": str(e)}
        except Exception as e:
            logger.exception("ASR recognition failed")
            return {"status": "error", "error": str(e)}


# ── Helpers ───────────────────────────────────────────────────────────────────

def _parse_vosk_result(result: dict) -> List[Dict[str, Any]]:
    """
    Parse Vosk FinalResult into our standard word list.
    Vosk word entry: {"word": str, "start": float, "end": float, "conf": float}
    """
    raw_words = result.get("result", [])
    output = []
    for w in raw_words:
        output.append({
            "word": w.get("word", ""),
            "score": float(w.get("conf", 0.0)),
            "start_ms": int(w.get("start", 0) * 1000),
            "end_ms": int(w.get("end", 0) * 1000),
        })
    return output
