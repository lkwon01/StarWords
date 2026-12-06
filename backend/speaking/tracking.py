"""Account-owned practice metadata. Never stores audio or transcripts."""
import json
import os
import time
import uuid
from datetime import datetime, timezone
from boto3.dynamodb.types import TypeSerializer

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError
from courses import valid_language, valid_listening_day, recognition_limit, prefix


def table():
    return boto3.resource('dynamodb').Table(os.environ['PRACTICE_TABLE'])


def start_session(subject, day, kind="speaking", language="ko"):
    if not os.environ.get('PRACTICE_TABLE'):
        return None
    session_id = str(uuid.uuid4())
    now = int(time.time())
    table().put_item(Item={'userId': subject, 'recordKey': 'session#' + session_id,
                          'day': day, 'kind': kind, 'language': language, 'startedAt': now, 'expiresAt': now + 86400})
    return session_id


def read_progress(subject, language="ko"):
    result = table().query(KeyConditionExpression=Key('userId').eq(subject) & Key('recordKey').begins_with(prefix(language, 'day')), ConsistentRead=True)
    return {'days': [{'day': int(row['day']), 'sessions': int(row.get('sessions', 0)),
                      'seconds': int(row.get('seconds', 0)), 'lastPracticedAt': row.get('lastPracticedAt')}
                     for row in result.get('Items', [])]}


def finish_session(subject, body):
    language = body.get('language', 'ko')
    if not valid_language(language):
        return 400, {'error': 'Unsupported learning language'}
    kind = body.get("kind", "speaking")
    limit = 300 if kind == "speaking" else 14400
    if kind not in ("speaking", "listening"):
        return 400, {"error": "Invalid activity type"}
    session_id = body.get('sessionId')
    seconds = body.get('seconds')
    if not isinstance(session_id, str) or len(session_id) != 36 or type(seconds) is not int or not 1 <= seconds <= limit:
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
    if record.get('language', 'ko') != language:
        return 400, {'error': 'Language does not match session'}
    if record.get('kind', 'speaking') != kind:
        return 400, {'error': 'Activity does not match session'}
    if 'completedAt' in record:
        return 200, {'saved': True}
    now = int(time.time())
    elapsed = now - int(record['startedAt'])
    if elapsed < 1 or elapsed > (600 if kind == "speaking" else 15000):
        return 400, {'error': 'Practice session expired or too short'}
    seconds = min(seconds, elapsed, limit)
    timestamp = datetime.now(timezone.utc).isoformat(timespec='milliseconds')
    activity = {'userId': subject, 'recordKey': prefix(language, 'activity') + timestamp + '#' + session_id,
                'occurredAt': timestamp, 'kind': kind, 'language': language, 'day': int(record['day']), 'seconds': seconds}
    if kind == 'listening':
        recognitions, stars = body.get('recognitions'), body.get('stars')
        maximum = recognition_limit(language, int(record['day']))
        if type(recognitions) is not int or not 0 <= recognitions <= maximum or type(stars) is not int or not 0 <= stars <= 3:
            return 400, {'error': 'Invalid listening result'}
        activity.update(recognitions=recognitions, stars=stars)
    serializer = TypeSerializer()
    activity_write = {'Put': {'TableName': db.name, 'Item': {key: serializer.serialize(value) for key, value in activity.items()},
                              'ConditionExpression': 'attribute_not_exists(recordKey)'}}
    # Mark once and aggregate in one transaction; retries cannot count a session twice.
    try:
        writes = [
            {'Update': {'TableName': db.name,
                        'Key': {k: {'S': v} for k, v in key.items()},
                        'UpdateExpression': 'SET completedAt = :time',
                        'ConditionExpression': 'attribute_exists(startedAt) AND attribute_not_exists(completedAt)',
                        'ExpressionAttributeValues': {':time': {'S': timestamp}}}},
            {'Update': {'TableName': db.name,
                        'Key': {'userId': {'S': subject}, 'recordKey': {'S': prefix(language, 'day') + str(record['day'])}},
                        'UpdateExpression': 'SET #day = :day, lastPracticedAt = :time ADD #sessions :one, #seconds :seconds',
                        'ExpressionAttributeNames': {'#day': 'day', '#sessions': 'sessions', '#seconds': 'seconds'},
                        'ExpressionAttributeValues': {':day': {'N': str(record['day'])}, ':time': {'S': timestamp},
                                                      ':one': {'N': '1'}, ':seconds': {'N': str(seconds)}}}}
        ]
        if kind == 'listening':
            writes = writes[:1]
        writes.append(activity_write)
        boto3.client('dynamodb').transact_write_items(TransactItems=writes)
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
            params = event.get('queryStringParameters') or {}
            language = params.get('language', 'ko')
            if not valid_language(language):
                return 400, {'error': 'Unsupported learning language'}
            return (200, read_activities(subject, params, language)) if params.get('view') == 'activities' else (200, read_progress(subject, language))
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
            language = body.get('language', 'ko')
            if not valid_language(language):
                return 400, {'error': 'Unsupported learning language'}
            if body.get('kind') == 'listening-start':
                day = body.get('day')
                if not valid_listening_day(language, day):
                    return 400, {'error': 'Invalid lesson day'}
                return 200, {'sessionId': start_session(subject, day, 'listening', language)}
            return finish_session(subject, body)
        return 405, {'error': 'Method not allowed'}
    except (ValueError, TypeError, UnicodeError):
        return 400, {'error': 'Invalid practice record'}
    except ClientError:
        return 503, {'error': 'Progress could not be saved or loaded. Please retry.'}


def read_activities(subject, params, language="ko"):
    def parse(value):
        if not isinstance(value, str):
            raise ValueError('Invalid timestamp')
        date = datetime.fromisoformat(value.replace('Z', '+00:00'))
        if date.utcoffset() is None:
            raise ValueError('Timezone required')
        return date.astimezone(timezone.utc)
    start, end = parse(params.get('from', '')), parse(params.get('to', ''))
    if not 0 < (end - start).total_seconds() <= 93 * 86400:
        raise ValueError('Choose up to 92 calendar days')
    lower = prefix(language, 'activity') + start.isoformat(timespec='milliseconds')
    upper = prefix(language, 'activity') + end.isoformat(timespec='milliseconds')
    query = {'KeyConditionExpression': Key('userId').eq(subject) & Key('recordKey').between(lower, upper),
             'ScanIndexForward': False, 'Limit': 50, 'ConsistentRead': True}
    cursor = params.get('cursor')
    if cursor:
        if not isinstance(cursor, str) or len(cursor) > 120 or not lower <= cursor < upper:
            raise ValueError('Invalid cursor')
        query['ExclusiveStartKey'] = {'userId': subject, 'recordKey': cursor}
    result = table().query(**query)
    activities = []
    for row in result.get('Items', []):
        item = {key: row[key] for key in ('occurredAt', 'kind')}
        item.update({key: int(row[key]) for key in ('day', 'seconds', 'recognitions', 'stars') if key in row})
        activities.append(item)
    return {'activities': activities, 'cursor': result.get('LastEvaluatedKey', {}).get('recordKey')}
