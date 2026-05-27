"""
FunEng Buddy — Python ML Sidecar
JSON-line protocol: one request per line, one response per line.

Supported commands:
  {"cmd": "tts", "text": "...", "voice": "owl", "speed": 1.0}
  {"cmd": "asr", "audio_path": "/tmp/recording.wav"}
  {"cmd": "ping"}
"""

import sys
import json
import logging
import traceback

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [sidecar] %(levelname)s %(message)s",
    stream=sys.stderr,
)

def load_engines():
    """Lazy-load engines on first use to speed up startup."""
    global _tts, _asr
    if _tts is None:
        from tts_engine import TTSEngine
        _tts = TTSEngine()
        logging.info("TTS engine ready")
    if _asr is None:
        from asr_engine import ASREngine
        _asr = ASREngine()
        logging.info("ASR engine ready")

_tts = None
_asr = None


def handle(request: dict) -> dict:
    cmd = request.get("cmd", "")

    if cmd == "ping":
        return {"status": "ok", "pong": True}

    if cmd == "tts":
        load_engines()
        text  = request.get("text", "")
        voice = request.get("voice", "owl")
        speed = float(request.get("speed", 1.0))
        return _tts.synthesize(text, voice, speed)

    if cmd == "asr":
        load_engines()
        audio_path = request.get("audio_path", "")
        return _asr.recognize(audio_path)

    return {"status": "error", "error": f"Unknown command: {cmd}"}


def main():
    logging.info("FunEng sidecar starting — ready for JSON-line requests")
    for raw_line in sys.stdin:
        raw_line = raw_line.strip()
        if not raw_line:
            continue
        try:
            request = json.loads(raw_line)
        except json.JSONDecodeError as e:
            resp = {"status": "error", "error": f"Invalid JSON: {e}"}
            print(json.dumps(resp), flush=True)
            continue

        try:
            response = handle(request)
        except Exception:
            tb = traceback.format_exc()
            logging.error("Unhandled exception:\n%s", tb)
            response = {"status": "error", "error": "Internal sidecar error"}

        print(json.dumps(response), flush=True)


if __name__ == "__main__":
    main()
