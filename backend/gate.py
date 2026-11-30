"""Pre-launch gate: launch time, the team password and signed team-session tokens.

The same token format is checked by the Vercel middleware (middleware.js) before any page or API
is served, and again here for the API routes, so the gate can't be skipped from the browser.
Token = "<expiry ms>.<hex HMAC-SHA256 of 'team:<expiry ms>' with TEAM_SESSION_SECRET>".
"""
import hashlib
import hmac
import os
import time

# Launch: December 2, 2026, 7:30 AM Asia/Manila (UTC+8) = 2026-12-01 23:30 UTC.
LAUNCH_AT_MS = int(os.environ.get("LAUNCH_AT_MS", "1796167800000"))
SESSION_MS = 7 * 24 * 60 * 60 * 1000  # team members stay unlocked for a week
COOKIE = "emobot_team"


def now_ms():
    return int(time.time() * 1000)


def launched(at_ms=None):
    return (now_ms() if at_ms is None else at_ms) >= LAUNCH_AT_MS


def gate_enabled():
    return os.environ.get("LAUNCH_GATE", "").lower() in ("1", "true", "yes")


def _secret():
    return os.environ.get("TEAM_SESSION_SECRET", "").encode()


def _sig(exp):
    return hmac.new(_secret(), f"team:{exp}".encode(), hashlib.sha256).hexdigest()


def sign_token(now_ms=None):
    exp = (now_ms if now_ms is not None else globals()["now_ms"]()) + SESSION_MS
    return f"{exp}.{_sig(exp)}"


def valid_token(token, now_ms=None):
    if not _secret() or not token or "." not in token:
        return False
    exp, sig = token.split(".", 1)
    if not exp.isdigit():
        return False
    current = now_ms if now_ms is not None else globals()["now_ms"]()
    return int(exp) > current and hmac.compare_digest(sig, _sig(int(exp)))


def password_ok(candidate):
    expected = os.environ.get("TEAM_PASSWORD", "")
    if not expected:
        return False  # no password configured: nobody gets early access
    return hmac.compare_digest(str(candidate).encode(), expected.encode())
