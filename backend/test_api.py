import unittest
from unittest.mock import patch

import app as app_module
import assistant
from app import app


class AskApiTests(unittest.TestCase):
    """The /api/ask route, with Gemini mocked so no test touches the network."""

    def setUp(self):
        app_module._hits.clear()
        self.client = app.test_client()

    def test_empty_question_is_rejected(self):
        res = self.client.post("/api/ask", json={"question": "   "})
        self.assertEqual(res.status_code, 400)

    def test_not_configured_returns_503(self):
        with patch.object(assistant, "ask", side_effect=assistant.NotConfigured()):
            res = self.client.post("/api/ask", json={"question": "What is waiting time?"})
        self.assertEqual(res.status_code, 503)
        self.assertEqual(res.get_json()["code"], "not_configured")

    def test_answer_passes_question_and_context(self):
        with patch.object(assistant, "ask", return_value="WT is TAT minus BT.") as fake:
            res = self.client.post("/api/ask", json={"question": "What is WT?", "context": {"algorithm": "FCFS"}})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), {"answer": "WT is TAT minus BT.", "source": "gemini"})
        fake.assert_called_once_with("What is WT?", {"algorithm": "FCFS"})

    def test_gemini_failure_returns_502(self):
        with patch.object(assistant, "ask", side_effect=RuntimeError("timeout")):
            res = self.client.post("/api/ask", json={"question": "Why?"})
        self.assertEqual(res.status_code, 502)

    def test_prompt_is_bounded(self):
        prompt = assistant.build_prompt("q" * 2000, {"x": "y" * 10000})
        self.assertLess(len(prompt), assistant.MAX_CONTEXT + assistant.MAX_QUESTION + 100)

    def test_long_question_is_rejected(self):
        res = self.client.post("/api/ask", json={"question": "q" * (assistant.MAX_QUESTION + 1)})
        self.assertEqual(res.status_code, 400)

    def test_non_object_body_is_rejected(self):
        res = self.client.post("/api/ask", json=["not", "an", "object"])
        self.assertEqual(res.status_code, 400)

    def test_ask_is_rate_limited(self):
        with patch.object(assistant, "ask", return_value="ok"):
            codes = [self.client.post("/api/ask", json={"question": "Hi"}).status_code for _ in range(app_module.RATE_LIMITS["/api/ask"] + 1)]
        self.assertEqual(codes[:-1], [200] * app_module.RATE_LIMITS["/api/ask"])
        self.assertEqual(codes[-1], 429)


class SimulateLimitTests(unittest.TestCase):
    """Input limits and size limits on /api/simulate."""

    def setUp(self):
        app_module._hits.clear()
        self.client = app.test_client()

    def post(self, processes, **extra):
        return self.client.post("/api/simulate", json={"algorithm": "SRTF", "processes": processes, **extra})

    def test_valid_run(self):
        self.assertEqual(self.post([{"pid": "P1", "arrivalTime": 0, "burstTime": 3}]).status_code, 200)

    def test_bad_inputs_get_400_not_500(self):
        bad = [
            [{"pid": "P1", "arrivalTime": 0, "burstTime": 101}],
            [{"pid": "P1", "arrivalTime": -1, "burstTime": 3}],
            [{"pid": "P1", "arrivalTime": 0, "burstTime": 2.5}],
            [{"pid": "P1", "arrivalTime": 0, "burstTime": True}],
            [{"pid": "P1", "arrivalTime": "1e9", "burstTime": 3}],
            [{"pid": "P" * 11, "arrivalTime": 0, "burstTime": 3}],
            ["not a process"],
            [{"pid": f"P{i}", "arrivalTime": 0, "burstTime": 1} for i in range(21)],
        ]
        for processes in bad:
            with self.subTest(processes=str(processes)[:60]):
                res = self.post(processes)
                self.assertEqual(res.status_code, 400)
                self.assertIn("error", res.get_json())

    def test_bad_priority_settings(self):
        p = [{"pid": "P1", "arrivalTime": 0, "burstTime": 3, "priority": 1}]
        for extra in ({"priorityMode": "sideways"}, {"lowerNumberHigher": "yes"}):
            res = self.client.post("/api/simulate", json={"algorithm": "PRIORITY", "processes": p, **extra})
            self.assertEqual(res.status_code, 400)
        p[0]["priority"] = 100
        res = self.client.post("/api/simulate", json={"algorithm": "PRIORITY", "processes": p})
        self.assertEqual(res.status_code, 400)

    def test_huge_body_is_rejected(self):
        res = self.client.post("/api/simulate", data="x" * 40_000, content_type="application/json")
        self.assertEqual(res.status_code, 413)

    def test_max_size_run_is_fast(self):
        import time
        processes = [{"pid": f"P{i}", "arrivalTime": 100, "burstTime": 100} for i in range(20)]
        start = time.monotonic()
        self.assertEqual(self.post(processes).status_code, 200)
        self.assertLess(time.monotonic() - start, 2)

    def test_rate_limit_window_resets(self):
        limit = app_module.RATE_LIMITS["/api/simulate"]
        for _ in range(limit):
            self.assertFalse(app_module.rate_limited("/api/simulate", "1.2.3.4", now=0))
        self.assertTrue(app_module.rate_limited("/api/simulate", "1.2.3.4", now=1))
        self.assertFalse(app_module.rate_limited("/api/simulate", "5.6.7.8", now=1))
        self.assertFalse(app_module.rate_limited("/api/simulate", "1.2.3.4", now=61))


if __name__ == "__main__":
    unittest.main()
