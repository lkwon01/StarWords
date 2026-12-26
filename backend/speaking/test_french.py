import json
import os
import unittest
from unittest.mock import MagicMock, patch
from datetime import datetime, timedelta, timezone
import boto3
from moto import mock_aws
import lambda_function as tutor
import tracking
from courses import valid_language, valid_listening_day, prefix, recognition_limit

class FrenchTutorTests(unittest.TestCase):
    def event(self, day=1, counts=None, mode='lesson', language='fr'):
        return {'requestContext': {'authorizer': {'jwt': {'claims': {'sub': 'learner'}}}},
                'body': json.dumps({'sdp': 'v=0\r\n', 'language': language, 'day': day, 'counts': counts or {'hello': 2}, 'mode': mode})}

    def test_french_prompts_explain_grammar_and_use_natural_origins(self):
        prompt = tutor.session_config({'hello': 2}, 1, 'fr')['instructions']
        for expected in ['Je m’appelle Anna', 'Je viens des États-Unis', 'plain English', 'Être means to be', 'pretend', 'five minutes']:
            self.assertIn(expected, prompt)
        self.assertNotRegex(prompt, r'[\uac00-\ud7a3\u4e00-\u9fff]')
        check = tutor.french_speaking_check_config()['instructions']
        self.assertIn('Présente-toi', check)
        self.assertIn('unofficial', check)
        self.assertTrue(valid_language('fr'))
        self.assertTrue(valid_listening_day('fr', 1))
        self.assertFalse(valid_listening_day('fr', 2))
        self.assertEqual(recognition_limit('fr', 1), 14)
        self.assertEqual(len({prefix(lang, 'day') for lang in ['ko', 'zh', 'es', 'fr']}), 4)

    def test_invalid_days_and_cross_language_words_fail_before_paid_call(self):
        for event in [self.event(day=2), self.event(counts={'china': 2}), self.event(counts={'korea': 2}), self.event(day=True)]:
            with patch.object(tutor, 'create_call') as create:
                self.assertEqual(tutor.lambda_handler(event, None)['statusCode'], 400)
                create.assert_not_called()
        self.assertEqual(tutor.lambda_handler({'body': self.event()['body']}, None)['statusCode'], 401)

    @patch.dict(os.environ, {'OPENAI_SECRET_ARN': 'secret', 'QUOTA_TABLE': 'quota'})
    def test_french_lesson_check_and_other_courses_share_the_existing_quota(self):
        secret = MagicMock()
        secret.get_secret_value.return_value = {'SecretString': '{"OPENAI_API_KEY":"key"}'}
        resource = MagicMock()
        with patch.object(tutor.boto3, 'client', return_value=secret), patch.object(tutor.boto3, 'resource', return_value=resource), patch.object(tutor, 'create_call', return_value='answer') as create, patch.object(tutor.tracking, 'start_session', return_value='issued') as start:
            self.assertEqual(tutor.lambda_handler(self.event(), None)['statusCode'], 200)
            self.assertEqual(start.call_args.kwargs['language'], 'fr')
            self.assertIn('Je m’appelle Anna', create.call_args.args[1]['instructions'])
            check = tutor.lambda_handler(self.event(mode='speaking_check'), None)
            self.assertEqual(json.loads(check['body'])['mode'], 'speaking_check')
            self.assertIn('Présente-toi', create.call_args.args[1]['instructions'])
            self.assertEqual(start.call_count, 1)
            self.assertEqual(tutor.lambda_handler(self.event(language='es'), None)['statusCode'], 200)
            calls = resource.Table.return_value.update_item.call_args_list
            self.assertEqual(calls[0].kwargs['Key'], calls[1].kwargs['Key'])
            self.assertEqual(calls[0].kwargs['Key'], calls[2].kwargs['Key'])

@mock_aws
class FrenchProgressTests(unittest.TestCase):
    def setUp(self):
        env=patch.dict(os.environ, {'AWS_DEFAULT_REGION':'us-east-1', 'PRACTICE_TABLE':'practice'})
        env.start();self.addCleanup(env.stop)
        boto3.setup_default_session(region_name='us-east-1')
        boto3.client('dynamodb').create_table(TableName='practice', BillingMode='PAY_PER_REQUEST', AttributeDefinitions=[{'AttributeName':'userId','AttributeType':'S'},{'AttributeName':'recordKey','AttributeType':'S'}], KeySchema=[{'AttributeName':'userId','KeyType':'HASH'},{'AttributeName':'recordKey','KeyType':'RANGE'}])

    def test_all_four_histories_stay_separate_and_sessions_cannot_change_language(self):
        now=datetime.now(timezone.utc)
        params={'from':(now-timedelta(days=1)).isoformat(), 'to':(now+timedelta(days=1)).isoformat()}
        for lang in ['ko','zh','es','fr']:
            with patch.object(tracking.time,'time',return_value=1000):
                session=tracking.start_session('learner',1,language=lang)
            with patch.object(tracking.time,'time',return_value=1030):
                if lang=='fr':
                    for wrong in ['ko','zh','es']:
                        self.assertEqual(tracking.finish_session('learner',{'sessionId':session,'language':wrong,'seconds':30})[0],400)
                body={'sessionId':session,'language':lang,'seconds':30}
                self.assertEqual(tracking.finish_session('learner',body)[0],200)
                self.assertEqual(tracking.finish_session('learner',body)[0],200)
        for lang in ['ko','zh','es','fr']:
            self.assertEqual(tracking.read_progress('learner',lang)['days'][0]['sessions'],1)
            self.assertEqual(len(tracking.read_activities('learner',params,lang)['activities']),1)
            self.assertEqual(tracking.read_progress('other',lang),{'days':[]})
