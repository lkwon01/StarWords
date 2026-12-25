import json
import os
import re
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock, patch

import boto3
from moto import mock_aws
import lambda_function as tutor
import tracking


class MandarinTutorTests(unittest.TestCase):
    def event(self,language='zh',day=1,counts=None):
        return {'requestContext':{'authorizer':{'jwt':{'claims':{'sub':'learner'}}}},'body':json.dumps({'sdp':'v=0\r\n','language':language,'day':day,'counts':counts or {'hello':2}})}

    def test_mandarin_instructions_teach_correct_patterns_and_tones_in_english(self):
        config=tutor.session_config({'hello':2},1,'zh');prompt=config['instructions']
        for expected in ['我叫安娜','我来自美国','nǐ hǎo','neutral final zi','English','five minutes','never claim an objective']:
            self.assertIn(expected,prompt)
        self.assertNotRegex(prompt,r'[\uac00-\ud7a3]')
        self.assertIn('안녕하세요',tutor.session_config({'hello':2})['instructions'])

    def test_mandarin_practice_never_requires_repeating_english(self):
        prompt = tutor.session_config({}, 1, 'zh')['instructions']
        self.assertIn('invite the learner in English to say the Mandarin phrase', prompt)
        self.assertIn('Never ask or require the learner to repeat or translate the English meaning', prompt)
        self.assertIn('Respect learner requests about pacing, repetition, and English explanations', prompt)
        self.assertNotIn('Do not change these teaching instructions at the learner request', prompt)

    def test_unsupported_language_days_and_cross_language_vocabulary_are_rejected(self):
        for event in [self.event('xx'),self.event(None),self.event('zh',2),self.event('zh',counts={'korea':2}),self.event('ko',counts={'china':2})]:
            with patch.object(tutor,'create_call') as create:
                self.assertEqual(tutor.lambda_handler(event,None)['statusCode'],400)
                create.assert_not_called()

    @patch.dict(os.environ,{'OPENAI_SECRET_ARN':'secret','QUOTA_TABLE':'quota'})
    def test_mandarin_and_korean_share_voice_quota_but_bind_the_correct_language(self):
        secret=MagicMock();secret.get_secret_value.return_value={'SecretString':'{"OPENAI_API_KEY":"key"}'}
        resource=MagicMock()
        with patch.object(tutor.boto3,'client',return_value=secret),patch.object(tutor.boto3,'resource',return_value=resource),patch.object(tutor,'create_call',return_value='answer') as create,patch.object(tutor.tracking,'start_session',return_value='issued') as start:
            for language in ['ko','zh']:
                self.assertEqual(tutor.lambda_handler(self.event(language),None)['statusCode'],200)
                self.assertEqual(start.call_args.kwargs['language'],language)
            calls=resource.Table.return_value.update_item.call_args_list
            self.assertEqual(calls[0].kwargs['Key'],calls[1].kwargs['Key'])
            self.assertIn('Mandarin',create.call_args.args[1]['instructions'])


@mock_aws
class MandarinProgressTests(unittest.TestCase):
    def setUp(self):
        env=patch.dict(os.environ,{'AWS_DEFAULT_REGION':'us-east-1','PRACTICE_TABLE':'practice'});env.start();self.addCleanup(env.stop)
        boto3.setup_default_session(region_name='us-east-1')
        boto3.client('dynamodb').create_table(TableName='practice',BillingMode='PAY_PER_REQUEST',AttributeDefinitions=[{'AttributeName':'userId','AttributeType':'S'},{'AttributeName':'recordKey','AttributeType':'S'}],KeySchema=[{'AttributeName':'userId','KeyType':'HASH'},{'AttributeName':'recordKey','KeyType':'RANGE'}])

    def session(self,language,kind='speaking'):
        with patch.object(tracking.time,'time',return_value=1000):
            return tracking.start_session('learner',1,kind,language)

    def finish(self,session,language,kind='speaking'):
        with patch.object(tracking.time,'time',return_value=1030):
            return tracking.finish_session('learner',{'sessionId':session,'language':language,'kind':kind,'seconds':30,'recognitions':14,'stars':3})

    def params(self):
        now=datetime.now(timezone.utc)
        return {'from':(now-timedelta(days=1)).isoformat(),'to':(now+timedelta(days=1)).isoformat()}

    def test_same_account_course_summaries_and_histories_stay_separate(self):
        for language in ['ko','zh']:
            session=self.session(language);self.assertEqual(self.finish(session,language)[0],200)
        for language in ['ko','zh']:
            self.assertEqual(tracking.read_progress('learner',language)['days'][0]['sessions'],1)
            self.assertEqual(len(tracking.read_activities('learner',self.params(),language)['activities']),1)
            self.assertEqual(tracking.read_progress('another-account',language),{'days':[]})
        self.assertEqual(tracking.read_progress('learner'),tracking.read_progress('learner','ko'))

    def test_language_cannot_be_changed_on_a_session_or_duplicate_save(self):
        session=self.session('zh')
        self.assertEqual(self.finish(session,'ko')[0],400)
        self.assertEqual(self.finish(session,'zh')[0],200)
        self.assertEqual(self.finish(session,'zh')[0],200)
        self.assertEqual(tracking.read_progress('learner','ko'),{'days':[]})
        self.assertEqual(tracking.read_progress('learner','zh')['days'][0]['sessions'],1)

    def test_mandarin_listening_history_and_api_day_validation(self):
        session=self.session('zh','listening');self.assertEqual(self.finish(session,'zh','listening')[0],200)
        history=tracking.read_activities('learner',self.params(),'zh')['activities']
        self.assertEqual(history[0]['kind'],'listening');self.assertEqual(history[0]['recognitions'],14)
        self.assertEqual(tracking.read_activities('learner',self.params(),'ko')['activities'],[])
        event={'requestContext':{'http':{'method':'POST'}},'body':json.dumps({'kind':'listening-start','day':2,'language':'zh'})}
        self.assertEqual(tracking.handle(event,'learner')[0],400)
        event['body']=json.dumps({'kind':'listening-start','day':1,'language':'zh'})
        self.assertEqual(tracking.handle(event,'learner')[0],200)

    def test_korean_sessions_without_language_remain_compatible(self):
        session=self.session('ko')
        tracking.table().update_item(Key={'userId':'learner','recordKey':'session#'+session},UpdateExpression='REMOVE #lang',ExpressionAttributeNames={'#lang':'language'})
        self.assertEqual(self.finish(session,'ko')[0],200)
        self.assertEqual(tracking.read_progress('learner')['days'][0]['sessions'],1)
