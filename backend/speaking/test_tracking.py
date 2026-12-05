import json
import os
import unittest
from unittest.mock import patch

import boto3
from moto import mock_aws
import lambda_function as tutor
import tracking


@mock_aws
class TrackingTests(unittest.TestCase):
    def setUp(self):
        env=patch.dict(os.environ,{"AWS_DEFAULT_REGION":"us-east-1","PRACTICE_TABLE":"practice"});env.start();self.addCleanup(env.stop)
        boto3.setup_default_session(region_name="us-east-1")
        boto3.client('dynamodb').create_table(TableName='practice',BillingMode='PAY_PER_REQUEST',
            AttributeDefinitions=[{'AttributeName':'userId','AttributeType':'S'},{'AttributeName':'recordKey','AttributeType':'S'}],
            KeySchema=[{'AttributeName':'userId','KeyType':'HASH'},{'AttributeName':'recordKey','KeyType':'RANGE'}])

    def begin(self,user='alice',day=4):
        with patch.object(tracking.time,'time',return_value=1000):
            return tracking.start_session(user,day)

    def finish(self,session,user='alice',seconds=30,now=1030):
        with patch.object(tracking.time,'time',return_value=now):
            return tracking.finish_session(user,{'sessionId':session,'seconds':seconds})

    def test_session_starts_without_counting_practice(self):
        self.begin()
        self.assertEqual(tracking.read_progress('alice'),{'days':[]})

    def test_save_is_atomic_idempotent_and_account_owned(self):
        session=self.begin()
        self.assertEqual(self.finish(session,user='bob')[0],404)
        self.assertEqual(self.finish(session)[0],200)
        self.assertEqual(self.finish(session)[0],200)
        row=tracking.read_progress('alice')['days'][0]
        self.assertEqual((row['day'],row['sessions'],row['seconds']),(4,1,30))
        self.assertEqual(tracking.read_progress('bob'),{'days':[]})
        self.assertEqual(set(row),{'day','sessions','seconds','lastPracticedAt'})

    def test_duration_is_bounded_by_server_elapsed_time(self):
        session=self.begin()
        self.assertEqual(self.finish(session,seconds=300,now=1005)[0],200)
        self.assertEqual(tracking.read_progress('alice')['days'][0]['seconds'],5)

    def test_multiple_sessions_aggregate_by_day(self):
        a=self.begin(day=2);b=self.begin(day=2);c=self.begin(day=6)
        for session in [a,b,c]: self.finish(session)
        rows=tracking.read_progress('alice')['days']
        self.assertEqual([(r['day'],r['sessions'],r['seconds']) for r in rows],[(2,2,60),(6,1,30)])

    def test_invalid_and_expired_records_do_not_count(self):
        session=self.begin()
        for seconds in [0,-1,301,True,'30',1.5,None]:
            self.assertEqual(self.finish(session,seconds=seconds)[0],400)
        self.assertEqual(self.finish(session,now=2000)[0],400)
        self.assertEqual(self.finish(session,now=1000)[0],400)
        self.assertEqual(tracking.read_progress('alice'),{'days':[]})

    def test_anonymous_and_unconfigured_api(self):
        event={'rawPath':'/speaking/progress','requestContext':{'http':{'method':'GET'}}}
        self.assertEqual(tutor.lambda_handler(event,None)['statusCode'],401)
        event['requestContext']['authorizer']={'jwt':{'claims':{'sub':'alice'}}}
        self.assertEqual(json.loads(tutor.lambda_handler(event,None)['body']),{'days':[]})
        with patch.dict(os.environ,{'PRACTICE_TABLE':''}):
            self.assertEqual(tutor.lambda_handler(event,None)['statusCode'],503)

    def test_body_cannot_select_another_account_or_day(self):
        session=self.begin(day=2)
        event={'rawPath':'/speaking/progress','requestContext':{'http':{'method':'POST'},'authorizer':{'jwt':{'claims':{'sub':'alice'}}}},
               'body':json.dumps({'sessionId':session,'seconds':20,'userId':'bob','day':6})}
        with patch.object(tracking.time,'time',return_value=1030):
            self.assertEqual(tutor.lambda_handler(event,None)['statusCode'],200)
        self.assertEqual(tracking.read_progress('alice')['days'][0]['day'],2)
        self.assertEqual(tracking.read_progress('bob'),{'days':[]})

    def test_transaction_failure_does_not_mark_session_completed(self):
        from botocore.exceptions import ClientError
        session=self.begin()
        with patch.object(tracking.boto3,'client') as client:
            client.return_value.transact_write_items.side_effect=ClientError({'Error':{'Code':'ProvisionedThroughputExceededException'}},'TransactWriteItems')
            with self.assertRaises(ClientError): self.finish(session)
        self.assertEqual(tracking.read_progress('alice'),{'days':[]})
        self.assertEqual(self.finish(session)[0],200)

    def test_full_five_minute_practice_is_saved(self):
        session=self.begin()
        self.assertEqual(self.finish(session,seconds=300,now=1300)[0],200)
        self.assertEqual(tracking.read_progress('alice')['days'][0]['seconds'],300)
