"""EmoBot's chat answers through Google Gemini.

Gemini only explains. Every schedule and metric is computed by scheduler.py;
the simulator sends those results here as context so Gemini explains real numbers.
"""
import json
import os

MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.8-flash")
MAX_QUESTION = 500
MAX_CONTEXT = 6000

SYSTEM = """You are EmoBot, a friendly tutor inside a CPU scheduling simulator used by PT 101 students.
Rules:
- Answer in at most 4 short sentences of plain text. No markdown, no lists, no code.
- Only help with CPU scheduling (FCFS, non-preemptive SJF, preemptive SRTF, Priority) and this simulator.
  For anything else, say politely that you only help with CPU scheduling.
- The simulator state in the message comes from the EmoBot engine and is the source of truth.
  Quote its numbers; never invent, change or recompute a different schedule.
- If there are no results yet, explain the idea and suggest pressing Run.
- Formulas: CT = completion time, TAT = CT - AT, WT = TAT - BT, RT = first start - AT.
- Ties go to the earlier arrival, then the lower process number."""


class NotConfigured(Exception):
    """No Gemini API key is set."""


def configured():
    return bool(os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY"))


_client = None


def _get_client():
    global _client
    if _client is None:
        from google import genai
        from google.genai import types
        _client = genai.Client(http_options=types.HttpOptions(timeout=20_000))  # ms; reads GEMINI_API_KEY
    return _client


def build_prompt(question, context):
    ctx = json.dumps(context or {}, separators=(",", ":"), ensure_ascii=False)[:MAX_CONTEXT]
    return f"Simulator state (JSON):\n{ctx}\n\nStudent question: {question[:MAX_QUESTION]}"


def ask(question, context):
    if not configured():
        raise NotConfigured()
    from google.genai import types
    response = _get_client().models.generate_content(
        model=MODEL,
        contents=build_prompt(question, context),
        config=types.GenerateContentConfig(system_instruction=SYSTEM, temperature=0.3, max_output_tokens=400),
    )
    text = (response.text or "").strip()
    return text or "I couldn't come up with an answer. Try asking another way."
