import json
import os
import unittest
from unittest.mock import MagicMock, patch
import lambda_function as tutor
from courses import valid_language, valid_listening_day, prefix, recognition_limit
from test_mandarin import MandarinProgressTests
from moto import mock_aws

class SpanishTutorTests(unittest.TestCase):
    def event(self, day=1, counts=None, mode='lesson'):
        return {'requestContext': {'authorizer': {'jwt': {'claims': {'sub': 'learner'}}}},
                'body': json.dumps({'sdp': 'v=0\r\n', 'language': 'es', 'day': day, 'counts': counts or {'hello': 2}, 'mode': mode})}

    def test_spanish_prompts_and_language_limits(self):
        prompt = tutor.session_config({'hello': 2}, 1, 'es')['instructions']
        for expected in ['Me llamo Ana', 'Soy de Estados Unidos', 'English', 'pretend', 'five minutes']:
            self.assertIn(expected, prompt)
        self.assertNotRegex(prompt, r'[\uac00-\ud7a3\u4e00-\u9fff]')
        self.assertIn('Preséntate', tutor.spanish_speaking_check_config()['instructions'])
        self.assertTrue(valid_language('es'))
        self.assertTrue(valid_listening_day('es', 1))
        self.assertFalse(valid_listening_day('es', 2))
        self.assertEqual(recognition_limit('es', 1), 14)
        self.assertEqual(len({prefix(lang, 'day') for lang in ['ko', 'zh', 'es']}), 3)

    def test_invalid_spanish_days_and_other_course_words_fail_before_paid_call(self):
        for event in [self.event(day=2), self.event(counts={'china': 2}), self.event(counts={'korea': 2})]:
            with patch.object(tutor, 'create_call') as create:
                self.assertEqual(tutor.lambda_handler(event, None)['statusCode'], 400)
                create.assert_not_called()

    @patch.dict(os.environ, {'OPENAI_SECRET_ARN': 'secret', 'QUOTA_TABLE': 'quota'})
    def test_spanish_lesson_and_check_share_existing_quota_and_route_server_prompts(self):
        secret = MagicMock()
        secret.get_secret_value.return_value = {'SecretString': '{"OPENAI_API_KEY":"key"}'}
        resource = MagicMock()
        with patch.object(tutor.boto3, 'client', return_value=secret), patch.object(tutor.boto3, 'resource', return_value=resource), patch.object(tutor, 'create_call', return_value='answer') as create, patch.object(tutor.tracking, 'start_session', return_value='issued') as start:
            self.assertEqual(tutor.lambda_handler(self.event(), None)['statusCode'], 200)
            self.assertEqual(start.call_args.kwargs['language'], 'es')
            self.assertIn('Me llamo Ana', create.call_args.args[1]['instructions'])
            check = tutor.lambda_handler(self.event(mode='speaking_check'), None)
            self.assertEqual(json.loads(check['body'])['mode'], 'speaking_check')
            self.assertIn('Preséntate', create.call_args.args[1]['instructions'])
            self.assertEqual(start.call_count, 1)
            calls = resource.Table.return_value.update_item.call_args_list
            self.assertEqual(calls[0].kwargs['Key'], calls[1].kwargs['Key'])

@mock_aws
class SpanishProgressTests(MandarinProgressTests):
    def test_all_three_language_histories_and_summaries_stay_separate(self):
        import tracking
        for lang in ['ko', 'zh', 'es']:
            session = self.session(lang)
            self.assertEqual(self.finish(session, lang)[0], 200)
        for lang in ['ko', 'zh', 'es']:
            self.assertEqual(tracking.read_progress('learner', lang)['days'][0]['sessions'], 1)
            self.assertEqual(len(tracking.read_activities('learner', self.params(), lang)['activities']), 1)
        session = self.session('es')
        self.assertEqual(self.finish(session, 'zh')[0], 400)
        self.assertEqual(self.finish(session, 'ko')[0], 400)
        self.assertEqual(self.finish(session, 'es')[0], 200)
