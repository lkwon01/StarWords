"""Local browser integration with mocked identity/API; no real learner records."""
import json
import os
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

class MissionBrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT)))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), headless=True,
                                            args=['--no-sandbox'])
    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()
    def setUp(self):
        self.context = self.browser.new_context()
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.records = set()
        self.posts = []
        self.fail = False
        self.context.add_init_script('''
          window.speechSynthesis = { getVoices: () => [], cancel() {}, speak() {}, speaking: false };
        ''')
        self.page.route('**/speech-helper.js', lambda route: route.fulfill(content_type='text/javascript', body='window.mobileSpeechHelper = { supportsSpeech: false, speakText: async () => ({ ok: true }) };'))
        self.page.route('**/main.js', lambda route: route.fulfill(content_type='text/javascript', body='''
          export const userManager = {
            getUser: async () => sessionStorage.getItem('test-signed-out') ? null :
              ({ access_token: 'test-token', profile: { sub: sessionStorage.getItem('test-account') || 'alice' }, expired: false }),
            events: { addUserLoaded() {}, addUserUnloaded() {} }
          };
        '''))
        self.page.route('**/progress-config.js', lambda route: route.fulfill(content_type='text/javascript', body='export const progressConfig = { apiBaseUrl: "https://api.example.test" };'))
        def api(route):
            account = self.page.evaluate("sessionStorage.getItem('test-account') || 'alice'")
            if self.fail:
                route.fulfill(status=503, content_type='application/json', body='{}')
                return
            if route.request.method == 'POST':
                self.posts.append(route.request.post_data_json)
                self.records.add(account)
            route.fulfill(content_type='application/json', body=json.dumps({'lessonId': 'mission-1', 'completed': account in self.records}))
        self.page.route('https://api.example.test/progress', api)
        self.url = f'http://127.0.0.1:{self.server.server_port}/mission/mission-1/'
    def tearDown(self):
        self.context.close()
    def loaded(self):
        self.page.wait_for_function("document.getElementById('accountProgressStatus').textContent.includes('No Mission')")
    def complete_practice(self):
        self.page.locator('#startMissionBtn').click()
        self.page.locator('#nameInput').fill('Test Learner')
        self.page.locator('#generateBtn').click()
        self.page.locator('#reportBtn').click()
    def test_save_refresh_replay_and_account_isolation(self):
        self.page.goto(self.url)
        self.loaded()
        self.assertTrue(self.page.locator('#saveAccountProgress').is_disabled())
        self.complete_practice()
        self.assertEqual(self.posts, [])
        self.page.locator('#saveAccountProgress').click()
        self.page.wait_for_function("document.getElementById('accountProgressStatus').textContent.includes('saved to your account')")
        self.assertEqual(self.posts, [{'lessonId': 'mission-1', 'completed': True}])
        self.page.reload()
        self.page.wait_for_function("document.getElementById('accountProgressStatus').textContent.includes('saved to your account')")
        self.assertTrue(self.page.evaluate('state.missionCompleted'))
        self.assertEqual(self.page.locator('#xpValue').inner_text(), '100 / 100')
        self.page.locator('#resetBtn').click()
        self.page.reload()
        self.page.wait_for_function("document.getElementById('accountProgressStatus').textContent.includes('saved to your account')")
        self.assertTrue(self.page.evaluate('state.missionCompleted'))
        self.page.evaluate("sessionStorage.setItem('test-account', 'bob'); localStorage.clear()")
        self.page.reload()
        self.loaded()
        self.assertFalse(self.page.evaluate('state.missionCompleted'))
        self.assertEqual(self.errors, [])
    def test_failed_save_retry_and_sign_in_again(self):
        self.page.goto(self.url)
        self.loaded()
        self.complete_practice()
        self.fail = True
        self.page.locator('#saveAccountProgress').click()
        self.page.wait_for_function("document.getElementById('accountProgressStatus').textContent.includes('Retry when')")
        self.assertEqual(self.records, set())
        self.fail = False
        self.page.locator('#saveAccountProgress').click()
        self.page.wait_for_function("document.getElementById('accountProgressStatus').textContent.includes('saved to your account')")
        self.page.evaluate("sessionStorage.setItem('test-signed-out', '1')")
        self.page.reload()
        self.page.wait_for_function("document.getElementById('accountProgressStatus').textContent.includes('Sign in')")
        self.assertTrue(self.page.locator('#saveAccountProgress').is_disabled())
        self.page.evaluate("sessionStorage.removeItem('test-signed-out')")
        self.page.reload()
        self.page.wait_for_function("document.getElementById('accountProgressStatus').textContent.includes('saved to your account')")
        self.assertEqual(self.errors, [])
    def test_unconfigured_account_progress_is_honest(self):
        self.page.unroute('**/progress-config.js')
        self.page.goto(self.url)
        self.page.wait_for_function("document.getElementById('accountProgressStatus').textContent.includes('not connected yet')")
        self.assertTrue(self.page.locator('#saveAccountProgress').is_disabled())
        self.assertEqual(self.posts, [])
        self.assertEqual(self.errors, [])

if __name__ == '__main__':
    unittest.main()
