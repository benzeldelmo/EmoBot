import os
from pathlib import Path

from flask import Flask, request, jsonify
from flask_cors import CORS
from scheduler import run_schedule


def load_env_file(path=Path(__file__).with_name(".env")):
    """Read KEY=VALUE lines from backend/.env without overriding real environment variables."""
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_env_file()
import assistant  # noqa: E402  (reads GEMINI_MODEL after .env is loaded)

app = Flask(__name__)
CORS(app)

@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "EmoBot scheduling engine", "gemini": assistant.configured(), "model": assistant.MODEL})

@app.post("/api/simulate")
def simulate():
    payload = request.get_json(silent=True) or {}
    try:
        result = run_schedule(
            algorithm=payload.get("algorithm", ""),
            processes=payload.get("processes", []),
            priority_mode=payload.get("priorityMode", "non-preemptive"),
            lower_number_higher=payload.get("lowerNumberHigher", True),
        )
        return jsonify(result)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception:
        app.logger.exception("Unexpected simulation error")
        return jsonify({"error": "Something went wrong while running the simulation."}), 500

@app.post("/api/ask")
def ask():
    payload = request.get_json(silent=True) or {}
    question = str(payload.get("question", "")).strip()
    if not question:
        return jsonify({"error": "Type a question first."}), 400
    context = payload.get("context") if isinstance(payload.get("context"), dict) else {}
    try:
        return jsonify({"answer": assistant.ask(question, context), "source": "gemini"})
    except assistant.NotConfigured:
        return jsonify({"error": "Gemini is not set up. Add GEMINI_API_KEY to backend/.env.", "code": "not_configured"}), 503
    except Exception:
        app.logger.exception("Gemini request failed")
        return jsonify({"error": "Gemini could not answer right now.", "code": "gemini_failed"}), 502

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
