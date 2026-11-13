"""Lucky Paws DEV API: GET /leaderboard, POST /draw.
Environment: TABLE_NAME, ALLOWED_ORIGIN (e.g. https://dev.starwords.ai).
Use a separate DynamoDB table with partition key 'pk' (String).
"""
import json
import os
import secrets
import hashlib
import boto3
from boto3.dynamodb.conditions import Attr
from botocore.exceptions import ClientError

table = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])
origin = os.environ["ALLOWED_ORIGIN"]

def response(status, data):
    return {"statusCode": status, "headers": {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Cache-Control": "no-store",
    }, "body": json.dumps(data)}

def handler(event, context):
    method = event.get("requestContext", {}).get("http", {}).get("method", event.get("httpMethod", ""))
    path = event.get("rawPath", event.get("path", "")).rstrip("/")
    if method == "OPTIONS":
        return response(204, {})
    if method == "GET" and path.endswith("/leaderboard"):
        # Only participant records; codes are never returned to browsers.
        items = table.scan(FilterExpression=Attr("kind").eq("participant"),
                           ProjectionExpression="#n,score", ExpressionAttributeNames={"#n": "name"}).get("Items", [])
        # For a small team, a single scan is sufficient, but paginate when needed.
        # A 14-person team fits in DynamoDB's 1MB scan page.
        participants = [{"name": item["name"], "score": int(item["score"]) if "score" in item else None} for item in items]
        participants.sort(key=lambda p:(p["score"] is None, -(p["score"] or 0), p["name"].casefold()))
        return response(200, {"participants": participants})
    if method == "POST" and path.endswith("/draw"):
        try: body = json.loads(event.get("body") or "{}")
        except (ValueError, TypeError): return response(400, {"error": "Invalid request."})
        code = body.get("code", "")
        if not isinstance(code, str) or len(code) > 128 or len(code) < 16:
            return response(400, {"error": "Invalid code."})
        key = "participant#" + hashlib.sha256(code.strip().encode()).hexdigest()
        # A conditional update ensures only the first concurrent request can assign a number.
        score = secrets.randbelow(1000) + 1
        try:
            updated = table.update_item(
                Key={"pk": key},
                UpdateExpression="SET score = :score",
                ConditionExpression="attribute_exists(pk) AND attribute_not_exists(score) AND #kind = :kind",
                ExpressionAttributeNames={"#kind": "kind"},
                ExpressionAttributeValues={":score": score, ":kind": "participant"},
                ReturnValues="ALL_NEW",
            )["Attributes"]
            return response(200, {"name": updated["name"], "score": score, "already_drawn": False})
        except ClientError as exc:
            if exc.response["Error"]["Code"] != "ConditionalCheckFailedException":
                raise
            existing = table.get_item(Key={"pk": key}, ConsistentRead=True).get("Item")
            if not existing or existing.get("kind") != "participant":
                return response(403, {"error": "Code not recognized."})
            return response(200, {"name": existing["name"], "score": int(existing["score"]), "already_drawn": True})
    return response(404, {"error": "Not found."})
