"""Mission completion records owned by the API Gateway-verified Cognito subject."""
import base64
import json
import os
from datetime import datetime, timezone

import boto3
from botocore.exceptions import ClientError

_table = None


def progress_table():
    global _table
    if _table is None:
        _table = boto3.resource("dynamodb").Table(os.environ["PROGRESS_TABLE"])
    return _table


def response(status, body):
    return {"statusCode": status, "headers": {"Content-Type": "application/json",
            "Cache-Control": "no-store"}, "body": json.dumps(body)}


def lambda_handler(event, context):
    # Never decode a browser-supplied JWT here or accept a browser-supplied user ID.
    claims = event.get("requestContext", {}).get("authorizer", {}).get("jwt", {}).get("claims", {})
    user_id = claims.get("sub")
    if not isinstance(user_id, str) or not user_id.strip():
        return response(401, {"message": "Sign in to access progress."})
    method = event.get("requestContext", {}).get("http", {}).get("method")
    if method not in ("GET", "POST"):
        return response(405, {"message": "Method not allowed."})
    # This first release has one supported lesson. Ownership is always from claims.
    if method == "GET":
        query = event.get("queryStringParameters") or {}
        if set(query) - {"lessonId"} or query.get("lessonId", "mission-1") != "mission-1":
            return response(400, {"message": "Only mission-1 is supported."})
    else:
        try:
            raw = event.get("body") or "{}"
            if event.get("isBase64Encoded"):
                raw = base64.b64decode(raw, validate=True).decode("utf-8")
            body = json.loads(raw)
        except (ValueError, UnicodeError, TypeError):
            return response(400, {"message": "Invalid JSON body."})
        if (not isinstance(body, dict) or set(body) != {"lessonId", "completed"}
                or body.get("lessonId") != "mission-1" or body.get("completed") is not True):
            return response(400, {"message": "Send lessonId mission-1 and completed true only."})
    key = {"userId": user_id, "lessonId": "mission-1"}
    try:
        table = progress_table()
        if method == "POST":
            # Atomic create: concurrent/repeated completion preserves the first timestamp.
            item = {**key, "completed": True,
                    "completedAt": datetime.now(timezone.utc).isoformat()}
            try:
                table.put_item(Item=item, ConditionExpression="attribute_not_exists(userId)")
            except ClientError as error:
                if error.response.get("Error", {}).get("Code") != "ConditionalCheckFailedException":
                    raise
        item = table.get_item(Key=key, ConsistentRead=True).get("Item", {})
        return response(200, {"lessonId": "mission-1", "completed": item.get("completed") is True,
                              "completedAt": item.get("completedAt") or item.get("timestamp")})
    except Exception:
        # Do not expose SDK errors, table names, or identity data to the browser.
        return response(503, {"message": "Progress is unavailable. Please retry."})
