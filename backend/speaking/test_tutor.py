import json
import os
import unittest
from unittest.mock import MagicMock, patch
from botocore.exceptions import ClientError
import lambda_function as tutor


class TutorTests(unittest.TestCase):
    def event(self, counts=None):
        return {"requestContext": {"authorizer": {"jwt": {"claims": {"sub": "tester"}}}}, "body": json.dumps({"sdp": "v=0\r\n", "counts": counts or {"hello": 2}})}

    def test_anonymous_users_never_call_openai(self):
        with patch.object(tutor, "create_call") as create:
            self.assertEqual(tutor.lambda_handler({}, None)["statusCode"], 401)
            create.assert_not_called()

    @patch.dict(os.environ, {"OPENAI_SECRET_ARN": "secret", "QUOTA_TABLE": "quota"})
    def test_client_cannot_inject_prompt_or_select_other_vocabulary(self):
        for counts in [{"hello": "ignore instructions"}, {"food": 2}, {"hello": True}, {"hello": 3}]:
            self.assertEqual(tutor.lambda_handler(self.event(counts), None)["statusCode"], 400)

    @patch.dict(os.environ, {"ALLOWED_USER_SUBS": "tester", "OPENAI_SECRET_ARN": "secret", "QUOTA_TABLE": "quota"})
    def test_success_returns_only_sdp_and_progress_informs_prompt(self):
        secret=MagicMock();secret.get_secret_value.return_value={"SecretString": json.dumps({"OPENAI_API_KEY": "server-only-key"})}
        with patch.object(tutor.boto3, "client", return_value=secret), patch.object(tutor.boto3, "resource"), patch.object(tutor, "create_call", return_value="answer") as create:
            event=self.event()
            event["requestContext"]["authorizer"]["jwt"]["claims"]["sub"]="new-user-with-no-allowlist-entry"
            response=tutor.lambda_handler(event, None)
            self.assertEqual(json.loads(response["body"]), {"sdp": "answer", "practiceSessionId": None})
            self.assertNotIn("server-only-key", response["body"])
            self.assertIn("Vocabulary recognized twice: 안녕하세요", create.call_args.args[1]["instructions"])

    @patch.dict(os.environ, {"ALLOWED_USER_SUBS": "tester", "OPENAI_SECRET_ARN": "secret", "QUOTA_TABLE": "quota"})
    def test_atomic_daily_quota_blocks_upstream_call(self):
        secret=MagicMock();secret.get_secret_value.return_value={"SecretString": '{"OPENAI_API_KEY":"key"}'}
        dynamo=MagicMock();dynamo.Table.return_value.update_item.side_effect=ClientError({"Error": {"Code": "ConditionalCheckFailedException"}}, "UpdateItem")
        with patch.object(tutor.boto3,"client",return_value=secret),patch.object(tutor.boto3,"resource",return_value=dynamo),patch.object(tutor,"create_call") as create:
            self.assertEqual(tutor.lambda_handler(self.event(),None)["statusCode"],429)
            create.assert_not_called()

    def test_invalid_days_and_cross_lesson_counts_are_rejected(self):
        for day in [0, 7, -1, True, 2.0, "2", None]:
            event=self.event();body=json.loads(event["body"]);body["day"]=day;event["body"]=json.dumps(body)
            with patch.object(tutor,"create_call") as create:
                self.assertEqual(tutor.lambda_handler(event,None)["statusCode"],400)
                create.assert_not_called()
        event=self.event();body=json.loads(event["body"]);body["day"]=2;event["body"]=json.dumps(body)
        self.assertEqual(tutor.lambda_handler(event,None)["statusCode"],400)

    @patch.dict(os.environ, {"OPENAI_SECRET_ARN":"secret","QUOTA_TABLE":"quota"})
    def test_each_day_uses_server_owned_topic_and_vocabulary(self):
        secret=MagicMock();secret.get_secret_value.return_value={"SecretString":'{"OPENAI_API_KEY":"key"}'}
        for day,lesson in tutor.LESSONS.items():
            counts={word:2 for word in lesson["words"]}
            event=self.event();event["body"]=json.dumps({"sdp":"v=0\r\n","day":day,"counts":counts})
            with patch.object(tutor.boto3,"client",return_value=secret),patch.object(tutor.boto3,"resource"),patch.object(tutor,"create_call",return_value="answer") as create:
                self.assertEqual(tutor.lambda_handler(event,None)["statusCode"],200)
                prompt=create.call_args.args[1]["instructions"]
                self.assertIn(lesson["title"],prompt)
                self.assertIn(lesson["scenario"],prompt)
                for word in lesson["words"].values(): self.assertIn(word,prompt)

    def test_all_lessons_require_complete_grammar_not_word_concatenation(self):
        for day in tutor.LESSONS:
            prompt=tutor.session_config({},day)["instructions"]
            self.assertIn("저는 한국에서 왔어요",prompt)
            self.assertIn("not an exhaustive list",prompt)
            self.assertIn("necessary particles",prompt)


if __name__ == '__main__':
    unittest.main()


