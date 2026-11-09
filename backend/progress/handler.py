"""Mission progress Lambda handler. API Gateway HTTP API JWT authorizer required."""
import json
import os
from datetime import datetime, timezone

import boto3
from botocore.exceptions import ClientError
from boto3.dynamodb.conditions import Key

MISSION_IDS = {f"mission-{n}" for n in range(1, 8)}
TABLE_NAME = os.environ.get("PROGRESS_TABLE", "")
_table = None


def response(status, data):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json", "Cache-Control": "no-store"},
        "body": json.dumps(data),
    }


def handler(event, context):
    global _table
    claims = (
        (event.get("requestContext") or {}).get("authorizer") or {}
    ).get("jwt", {}).get("claims", {})
    user_id = claims.get("sub")
    if not user_id:
        return response(401, {"error": "Authentication required"})
    if not TABLE_NAME:
        return response(503, {"error": "Progress storage not configured"})
    if _table is None:
        _table = boto3.resource("dynamodb").Table(TABLE_NAME)

    method = (event.get("requestContext") or {}).get("http", {}).get("method")
    path = event.get("rawPath", "").rstrip("/")
    if path == "/progress" and method == "GET":
        try:
            items = _table.query(
                KeyConditionExpression=Key("userId").eq(user_id)
            )["Items"]
            return response(200, {"completed": [
                {"missionId": item["missionId"], "completedAt": item["completedAt"]}
                for item in items if item["missionId"] in MISSION_IDS
            ]})
        except ClientError:
            return response(500, {"error": "Unable to load progress"})

    if path.startswith("/progress/") and method == "PUT":
        mission_id = path.split("/")[-1]
        if mission_id not in MISSION_IDS:
            return response(400, {"error": "Unknown mission"})
        now = datetime.now(timezone.utc).isoformat()
        try:
            _table.update_item(
                Key={"userId": user_id, "missionId": mission_id},
                UpdateExpression="SET completedAt = if_not_exists(completedAt, :now)",
                ExpressionAttributeValues={":now": now},
            )
            return response(200, {"missionId": mission_id, "completed": True})
        except ClientError:
            return response(500, {"error": "Unable to save progress"})

    return response(404, {"error": "Not found"})
