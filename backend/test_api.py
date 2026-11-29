import unittest
from unittest.mock import patch

import assistant
from app import app


class AskApiTests(unittest.TestCase):
    """The /api/ask route, with Gemini mocked so no test touches the network."""

    def setUp(self):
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


if __name__ == "__main__":
    unittest.main()
