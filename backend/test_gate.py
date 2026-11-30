import unittest
from unittest.mock import patch

import gate


class GateTests(unittest.TestCase):
    def test_launch_time_is_dec_2_2026_0730_manila(self):
        # 7:30 AM PHT (UTC+8) = 23:30 UTC the day before
        self.assertEqual(gate.LAUNCH_AT_MS, 1796167800000)

    def test_launched_only_from_launch_time(self):
        self.assertFalse(gate.launched(gate.LAUNCH_AT_MS - 1))
        self.assertTrue(gate.launched(gate.LAUNCH_AT_MS))

    def test_token_round_trip(self):
        with patch.dict("os.environ", {"TEAM_SESSION_SECRET": "s3cret"}):
            token = gate.sign_token(now_ms=1000)
            self.assertTrue(gate.valid_token(token, now_ms=2000))

    def test_token_rejects_tampering_expiry_and_wrong_secret(self):
        with patch.dict("os.environ", {"TEAM_SESSION_SECRET": "s3cret"}):
            token = gate.sign_token(now_ms=1000)
            exp, sig = token.split(".")
            self.assertFalse(gate.valid_token(f"{int(exp) + 1}.{sig}", now_ms=2000))
            self.assertFalse(gate.valid_token(token, now_ms=int(exp) + 1))
            self.assertFalse(gate.valid_token("garbage", now_ms=2000))
            self.assertFalse(gate.valid_token("", now_ms=2000))
        with patch.dict("os.environ", {"TEAM_SESSION_SECRET": "other"}):
            self.assertFalse(gate.valid_token(token, now_ms=2000))

    def test_no_secret_means_no_valid_tokens(self):
        with patch.dict("os.environ", {"TEAM_SESSION_SECRET": ""}):
            self.assertFalse(gate.valid_token("1.abc", now_ms=0))

    def test_password_check(self):
        with patch.dict("os.environ", {"TEAM_PASSWORD": "open sesame"}):
            self.assertTrue(gate.password_ok("open sesame"))
            self.assertFalse(gate.password_ok("open sesam"))
            self.assertFalse(gate.password_ok(""))
        with patch.dict("os.environ", {"TEAM_PASSWORD": ""}):
            self.assertFalse(gate.password_ok(""))  # unset password never unlocks


if __name__ == "__main__":
    unittest.main()
