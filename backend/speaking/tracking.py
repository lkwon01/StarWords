"""Account-owned practice metadata. Never stores audio or transcripts."""
import json
import os
import time
import uuid
from datetime import datetime, timezone

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError


def table():
    return boto3.resource('dynamodb').Table(os.environ['PRACTICE_TABLE'])


def start_session(subject, day):
    if not os.environ.get('PRACTICE_TABLE'):
        return None
    session_id = str(uuid.uuid4())
    now = int(time.time())
    table().put_item(Item={'userId': subject, 'recordKey': 'session#' + session_id,
                          'day': day, 'startedAt': now, 'expiresAt': now + 86400})
    return session_id


def read_progress(subject):
    result = table().query(KeyConditionExpression=Key('userId').eq(subject) & Key('recordKey').begins_with('day#'), ConsistentRead=True)
    return {'days': [{'day': int(row['day']), 'sessions': int(row.get('sessions', 0)),
                      'seconds': int(row.get('seconds', 0)), 'lastPracticedAt': row.get('lastPracticedAt')}
                     for row in result.get('Items', [])]}


def finish_session(subject, body):
    session_id = body.get('sessionId')
    seconds = body.get('seconds')
    if not isinstance(session_id, str) or len(session_id) != 36 or type(seconds) is not int or not 1 <= seconds <= 300:
        return 400, {'error': 'Invalid practice record'}
    try:
        uuid.UUID(session_id)
    except ValueError:
        return 400, {'error': 'Invalid practice record'}
    db = table()
    key = {'userId': subject, 'recordKey': 'session#' + session_id}
    record = db.get_item(Key=key, ConsistentRead=True).get('Item')
    if not record:
        return 404, {'error': 'Practice session not found'}
    if 'completedAt' in record:
        return 200, {'saved': True}
    now = int(time.time())
    elapsed = now - int(record['startedAt'])
    if elapsed < 1 or elapsed > 600:
        return 400, {'error': 'Practice session expired or too short'}
    seconds = min(seconds, elapsed, 300)
    timestamp = datetime.now(timezone.utc).isoformat()
    # Mark once and aggregate in one transaction; retries cannot count a session twice.
    try:
        boto3.client('dynamodb').transact_write_items(TransactItems=[
            {'Update': {'TableName': db.name,
                        'Key': {k: {'S': v} for k, v in key.items()},
                        'UpdateExpression': 'SET completedAt = :time',
                        'ConditionExpression': 'attribute_exists(startedAt) AND attribute_not_exists(completedAt)',
                        'ExpressionAttributeValues': {':time': {'S': timestamp}}}},
            {'Update': {'TableName': db.name,
                        'Key': {'userId': {'S': subject}, 'recordKey': {'S': 'day#' + str(record['day'])}},
                        'UpdateExpression': 'SET #day = :day, lastPracticedAt = :time ADD #sessions :one, #seconds :seconds',
                        'ExpressionAttributeNames': {'#day': 'day', '#sessions': 'sessions', '#seconds': 'seconds'},
                        'ExpressionAttributeValues': {':day': {'N': str(record['day'])}, ':time': {'S': timestamp},
                                                      ':one': {'N': '1'}, ':seconds': {'N': str(seconds)}}}}
        ])
    except ClientError as error:
        if error.response.get('Error', {}).get('Code') == 'TransactionCanceledException':
            latest = db.get_item(Key=key, ConsistentRead=True).get('Item', {})
            if 'completedAt' in latest:
                return 200, {'saved': True}
        raise
    return 200, {'saved': True}


def handle(event, subject):
    if not os.environ.get('PRACTICE_TABLE'):
        return 503, {'error': 'Account tracking is not configured yet'}
    method = event.get('requestContext', {}).get('http', {}).get('method')
    try:
        if method == 'GET':
            return 200, read_progress(subject)
        if method == 'POST':
            raw = event.get('body', '')
            if event.get('isBase64Encoded'):
                import base64
                raw = base64.b64decode(raw, validate=True).decode()
            if len(raw.encode()) > 2048:
                return 400, {'error': 'Invalid practice record'}
            body = json.loads(raw)
            if not isinstance(body, dict):
                return 400, {'error': 'Invalid practice record'}
            return finish_session(subject, body)
        return 405, {'error': 'Method not allowed'}
    except (ValueError, TypeError, UnicodeError):
        return 400, {'error': 'Invalid practice record'}
    except ClientError:
        return 503, {'error': 'Progress could not be saved or loaded. Please retry.'}
