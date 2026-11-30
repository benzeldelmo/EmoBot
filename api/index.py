"""Vercel entry point: serves the Flask app in backend/ as one serverless function."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app import app  # noqa: E402,F401  (Vercel looks for a WSGI object named `app`)
