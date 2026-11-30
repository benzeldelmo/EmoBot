import os
import unittest
from unittest.mock import patch

# Tests must not depend on a developer's backend/.env: start with the launch gate off.
# (app.load_env_file only fills variables that aren't already set.) LaunchGateTests turn it on.
os.environ["LAUNCH_GATE"] = ""

import app as app_module
import assistant
import gate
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


class LaunchGateTests(unittest.TestCase):
    """Pre-launch gate on the API (enabled with LAUNCH_GATE=1)."""

    def setUp(self):
        app_module._hits.clear()
        self.client = app.test_client()
        self.env = patch.dict("os.environ", {"LAUNCH_GATE": "1", "TEAM_PASSWORD": "team pass", "TEAM_SESSION_SECRET": "k"})
        self.env.start()
        self.before = patch.object(gate, "now_ms", return_value=gate.LAUNCH_AT_MS - 60_000)
        self.before.start()

    def tearDown(self):
        self.before.stop()
        self.env.stop()

    def sim(self):
        return self.client.post("/api/simulate", json={"algorithm": "FCFS", "processes": [{"pid": "P1", "arrivalTime": 0, "burstTime": 1}]})

    def test_status_reports_server_time(self):
        data = self.client.get("/api/launch-status").get_json()
        self.assertEqual(data["launched"], False)
        self.assertEqual(data["launchAt"], gate.LAUNCH_AT_MS)
        self.assertEqual(data["now"], gate.LAUNCH_AT_MS - 60_000)

    def test_api_locked_before_launch(self):
        self.assertEqual(self.sim().status_code, 403)
        self.assertEqual(self.client.post("/api/ask", json={"question": "hi"}).status_code, 403)

    def test_wrong_password_is_rejected(self):
        res = self.client.post("/api/unlock", json={"password": "nope"})
        self.assertEqual(res.status_code, 401)
        self.assertNotIn("Set-Cookie", res.headers)

    def test_right_password_sets_http_only_cookie_and_unlocks_api(self):
        res = self.client.post("/api/unlock", json={"password": "team pass"})
        self.assertEqual(res.status_code, 200)
        cookie = res.headers["Set-Cookie"]
        self.assertIn("emobot_team=", cookie)
        self.assertIn("HttpOnly", cookie)
        self.assertIn("Secure", cookie)
        self.assertIn("SameSite=Lax", cookie)
        self.assertEqual(self.sim().status_code, 200)

    def test_forged_cookie_does_not_unlock(self):
        self.client.set_cookie("emobot_team", "9999999999999.deadbeef")
        self.assertEqual(self.sim().status_code, 403)

    def test_failed_attempts_are_rate_limited(self):
        codes = [self.client.post("/api/unlock", json={"password": "x"}).status_code for _ in range(app_module.RATE_LIMITS["/api/unlock"] + 1)]
        self.assertEqual(codes[-1], 429)

    def test_everything_opens_at_launch(self):
        with patch.object(gate, "now_ms", return_value=gate.LAUNCH_AT_MS):
            self.assertEqual(self.sim().status_code, 200)
            self.assertTrue(self.client.get("/api/launch-status").get_json()["launched"])

    def test_gate_off_when_not_enabled(self):
        with patch.dict("os.environ", {"LAUNCH_GATE": ""}):
            self.assertEqual(self.sim().status_code, 200)
