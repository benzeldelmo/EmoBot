import os
import threading
import time
from collections import defaultdict, deque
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
app.config["MAX_CONTENT_LENGTH"] = 32 * 1024  # bodies are tiny; anything bigger is rejected with 413
CORS(app)

# Requests per IP per 60 s. One Run sends 4 /api/simulate calls (one per algorithm).
RATE_LIMITS = {"/api/simulate": 60, "/api/ask": 10}
WINDOW = 60
_hits = defaultdict(deque)
_hits_lock = threading.Lock()


def rate_limited(path, ip, now=None):
    """Sliding-window counter. True when this request is over the limit."""
    # shortcut: in-memory and per-process, fine for one local server; use Flask-Limiter + Redis if deployed with several workers.
    now = time.monotonic() if now is None else now
    with _hits_lock:
        hits = _hits[(path, ip)]
        while hits and now - hits[0] >= WINDOW:
            hits.popleft()
        if len(hits) >= RATE_LIMITS[path]:
            return True
        hits.append(now)
        return False


def client_ip():
    # On Vercel every request comes through its proxy, which sets X-Forwarded-For; locally use the socket address.
    if os.environ.get("VERCEL"):
        return request.headers.get("X-Forwarded-For", "").split(",")[0].strip() or request.remote_addr
    return request.remote_addr


@app.before_request
def check_rate_limit():
    if request.path in RATE_LIMITS and request.method == "POST" and rate_limited(request.path, client_ip()):
        msg = "Too many questions. Wait a minute, then ask again." if request.path == "/api/ask" else "Too many runs. Wait a minute, then try again."
        return jsonify({"error": msg, "code": "rate_limited"}), 429


@app.errorhandler(413)
def too_large(_):
    return jsonify({"error": "That request is too large.", "code": "too_large"}), 413


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "EmoBot scheduling engine", "gemini": assistant.configured(), "model": assistant.MODEL})

@app.post("/api/simulate")
def simulate():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Send the simulation as JSON."}), 400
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
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Send the question as JSON."}), 400
    question = str(payload.get("question", "")).strip()
    if not question:
        return jsonify({"error": "Type a question first."}), 400
    if len(question) > assistant.MAX_QUESTION:
        return jsonify({"error": f"Keep questions under {assistant.MAX_QUESTION} characters."}), 400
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
