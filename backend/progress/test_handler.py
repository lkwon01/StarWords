"""Unit tests for the mission progress handler. Run: python -m unittest discover -s backend/progress -p 'test_*.py'"""
import importlib.util
import json
import pathlib
import unittest
from unittest.mock import Mock

spec = importlib.util.spec_from_file_location("progress_handler", pathlib.Path(__file__).with_name("handler.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def event(method, path, sub="learner-123"):
    return {"rawPath": path, "requestContext": {
        "http": {"method": method},
        "authorizer": {"jwt": {"claims": {"sub": sub}}} if sub else {}
    }}


class ProgressTests(unittest.TestCase):
    def setUp(self):
        module.TABLE_NAME = "test-progress"
        module._table = Mock()

    def test_requires_authorizer(self):
        self.assertEqual(module.handler(event("GET", "/progress", None), None)["statusCode"], 401)
        module._table.query.assert_not_called()

    def test_lists_only_valid_missions(self):
        module._table.query.return_value = {"Items": [
            {"missionId": "mission-1", "completedAt": "today"},
            {"missionId": "invalid", "completedAt": "today"}
        ]}
        result = module.handler(event("GET", "/progress"), None)
        self.assertEqual(json.loads(result["body"])["completed"], [
            {"missionId": "mission-1", "completedAt": "today"}
        ])

    def test_saves_mission_idempotently(self):
        result = module.handler(event("PUT", "/progress/mission-2"), None)
        self.assertEqual(result["statusCode"], 200)
        self.assertIn("if_not_exists", module._table.update_item.call_args.kwargs["UpdateExpression"])
        self.assertEqual(module._table.update_item.call_args.kwargs["Key"]["userId"], "learner-123")

    def test_rejects_unknown_mission(self):
        self.assertEqual(module.handler(event("PUT", "/progress/mission-999"), None)["statusCode"], 400)
        module._table.update_item.assert_not_called()


if __name__ == "__main__":
    unittest.main()
