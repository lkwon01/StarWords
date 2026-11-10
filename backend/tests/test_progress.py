import base64
import importlib.util
import json
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock
from unittest.mock import patch
from botocore.exceptions import ClientError

spec = importlib.util.spec_from_file_location("progress", Path(__file__).parents[1] / "src/handlers/progress.py")
progress = importlib.util.module_from_spec(spec)
spec.loader.exec_module(progress)

class Table:
    def __init__(self):
        self.items = {}
        self.lock = Lock()
    def put_item(self, Item, ConditionExpression):
        assert ConditionExpression == "attribute_not_exists(userId)"
        key = (Item["userId"], Item["lessonId"])
        with self.lock:
            if key in self.items:
                raise ClientError({"Error": {"Code": "ConditionalCheckFailedException"}}, "PutItem")
            self.items[key] = dict(Item)
    def get_item(self, Key, ConsistentRead):
        assert ConsistentRead
        return {"Item": self.items.get((Key["userId"], Key["lessonId"]), {})}

def event(user="alice", method="GET", body=None):
    return {"requestContext": {"http": {"method": method}, "authorizer": {"jwt": {"claims": {"sub": user}}}},
            "body": json.dumps({"lessonId": "mission-1", "completed": True} if body is None else body)}

class ProgressTests(unittest.TestCase):
    def setUp(self):
        self.table = Table()
        self.patcher = patch.object(progress, "progress_table", return_value=self.table)
        self.patcher.start()
        self.addCleanup(self.patcher.stop)
    def call(self, request):
        result = progress.lambda_handler(request, None)
        return result["statusCode"], json.loads(result["body"])
    def test_unauthenticated_never_reads_database(self):
        self.assertEqual(self.call({})[0], 401)
        self.assertEqual(self.call(event(user=""))[0], 401)
        progress.progress_table.assert_not_called()
    def test_completion_survives_new_request_and_counts_once(self):
        self.assertFalse(self.call(event())[1]["completed"])
        first = self.call(event(method="POST"))[1]
        self.assertTrue(first["completed"])
        self.assertEqual(self.call(event(method="POST"))[1], first)
        self.assertEqual(self.call(event())[1], first)
        self.assertEqual(len(self.table.items), 1)
    def test_concurrent_completion_keeps_one_record(self):
        with ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(lambda _: self.call(event(method="POST")), range(20)))
        self.assertTrue(all(status == 200 for status, _ in results))
        self.assertEqual(len({body["completedAt"] for _, body in results}), 1)
    def test_account_isolation(self):
        self.call(event(method="POST"))
        self.assertFalse(self.call(event(user="bob"))[1]["completed"])
        forged = event(user="bob", method="POST", body={"userId": "alice", "lessonId": "mission-1", "completed": True})
        self.assertEqual(self.call(forged)[0], 400)
        read = event(user="bob")
        read["queryStringParameters"] = {"userId": "alice"}
        self.assertEqual(self.call(read)[0], 400)
        self.assertEqual(len(self.table.items), 1)
    def test_validation(self):
        for body in [[], "text", {"lessonId": "mission-2", "completed": True},
                     {"lessonId": "mission-1", "completed": False},
                     {"lessonId": "mission-1", "completed": "true"}]:
            self.assertEqual(self.call(event(method="POST", body=body))[0], 400)
        request = event(method="POST")
        request["body"] = "{"
        self.assertEqual(self.call(request)[0], 400)
        self.assertEqual(self.call(event(method="DELETE"))[0], 405)
    def test_base64_body(self):
        request = event(method="POST")
        request["body"] = base64.b64encode(request["body"].encode()).decode()
        request["isBase64Encoded"] = True
        self.assertEqual(self.call(request)[0], 200)
    def test_database_failure_is_generic_and_retryable(self):
        progress.progress_table.side_effect = RuntimeError("private table secret")
        status, body = self.call(event(method="POST"))
        self.assertEqual(status, 503)
        self.assertNotIn("secret", json.dumps(body))

if __name__ == "__main__":
    unittest.main()
