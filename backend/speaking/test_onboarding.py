import importlib.util, json, os, sys, types, unittest
from pathlib import Path
from unittest.mock import patch

class Db:
 def __init__(self): self.rows={}
 def put_item(self,Item): self.rows[Item['userId']]=Item
 def scan(self,**kwargs): return {'Items':list(self.rows.values())}
db=Db()
boto=types.ModuleType('boto3'); boto.resource=lambda name: types.SimpleNamespace(Table=lambda name:db)
exc=types.ModuleType('botocore.exceptions'); exc.ClientError=type('ClientError',(Exception,),{})
with patch.dict(sys.modules, {'boto3':boto,'botocore':types.ModuleType('botocore'),'botocore.exceptions':exc}):
 spec=importlib.util.spec_from_file_location('onboarding',str(Path(__file__).with_name('onboarding.py'))); m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class TestOnboarding(unittest.TestCase):
 def setUp(self):
  db.rows.clear(); self.env=patch.dict(os.environ,{'ONBOARDING_TABLE':'test','ONBOARDING_ADMIN_GROUP':'StarWordsAdmins'});self.env.start()
 def tearDown(self): self.env.stop()
 def event(self,method,body=None):return {'requestContext':{'http':{'method':method}},'body':json.dumps(body or {})}
 def test_user_save_is_bound_to_authenticated_subject_and_idempotent(self):
  data={'language':'ko','answers':[x[0] for x in m.OPTIONS]}; ev=self.event('POST',data)
  self.assertEqual(m.handle(ev,'account-a',{})[0],200);self.assertEqual(m.handle(ev,'account-a',{})[0],200);self.assertEqual(list(db.rows),['account-a'])
  data['userId']='victim';self.assertEqual(m.handle(self.event('POST',data),'account-a',{})[0],400)
 def test_gateway_group_claim_formats_and_denial(self):
  for group in (['StarWordsAdmins','Other'], '[StarWordsAdmins Other]', '[Other, StarWordsAdmins]', 'StarWordsAdmins,Other', 'StarWordsAdmins', '["Other", "StarWordsAdmins"]'):
   self.assertTrue(m.is_admin({'cognito:groups':group}),group)
  for group in ('[StarWordsAdminsImposter Other]', ['NotStarWordsAdmins'], [], None):
   self.assertFalse(m.is_admin({'cognito:groups':group}),group)
 def test_invalid_answers_rejected(self):
  self.assertEqual(m.handle(self.event('POST',{'language':'ko','answers':['bad']*6}),'account-a',{})[0],400)
 def test_report_access_and_aggregates(self):
  ev=self.event('POST',{'language':'ko','answers':[x[0] for x in m.OPTIONS]});m.handle(ev,'account-a',{})
  self.assertEqual(m.handle(self.event('GET'),'account-a',{})[0],403)
  status,report=m.handle(self.event('GET'),'admin',{'cognito:groups':['StarWordsAdmins']});self.assertEqual(status,200);self.assertEqual(report['count'],1);self.assertEqual(report['counts']['languages']['ko'],1);self.assertNotIn('account-a',json.dumps(report))
if __name__=='__main__':unittest.main()
