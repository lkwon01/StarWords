import json
import os
import unittest
from unittest.mock import MagicMock, patch

import lambda_function as tutor


class SpeakingCheckTests(unittest.TestCase):
    def event(self, **values):
        payload = {"sdp": "v=0\r\n", "day": 1, "counts": {}, **values}
        return {"requestContext": {"authorizer": {"jwt": {"claims": {"sub": "tester"}}}},
                "body": json.dumps(payload)}

    def test_requires_sign_in(self):
        with patch.object(tutor, "create_call") as create:
            self.assertEqual(tutor.lambda_handler({"body": "{}"}, None)["statusCode"], 401)
            create.assert_not_called()

    def test_invalid_mode_and_language_are_rejected(self):
        for payload in ({"mode": "unexpected"}, {"mode": "speaking_check", "language": "invalid"}):
            with patch.object(tutor, "create_call") as create:
                self.assertEqual(tutor.lambda_handler(self.event(**payload), None)["statusCode"], 400)
                create.assert_not_called()

    def test_mandarin_check_uses_mandarin_and_avoids_official_claims(self):
        instructions = tutor.mandarin_speaking_check_config()["instructions"]
        self.assertIn("Mandarin", instructions)
        self.assertIn("请简单介绍一下自己", instructions)
        self.assertIn("insufficient evidence", instructions)
        self.assertIn("unofficial", instructions)
        self.assertNotIn("간단히", instructions)

    @patch.dict(os.environ, {"OPENAI_SECRET_ARN": "secret", "QUOTA_TABLE": "quota"})
    def test_check_uses_separate_prompt_and_does_not_create_lesson_progress(self):
        secret = MagicMock()
        secret.get_secret_value.return_value = {"SecretString": '{"OPENAI_API_KEY":"secret-key"}'}
        with patch.object(tutor.boto3, "client", return_value=secret), \
             patch.object(tutor.boto3, "resource"), \
             patch.object(tutor, "create_call", return_value="answer") as create, \
             patch.object(tutor.tracking, "start_session") as progress:
            result = tutor.lambda_handler(self.event(mode="speaking_check"), None)
            self.assertEqual(result["statusCode"], 200)
            self.assertEqual(json.loads(result["body"]), {"sdp": "answer", "mode": "speaking_check"})
            self.assertIn("unofficial", create.call_args.args[1]["instructions"].lower())
            self.assertIn("insufficient", create.call_args.args[1]["instructions"].lower())
            progress.assert_not_called()


if __name__ == "__main__":
    unittest.main()
