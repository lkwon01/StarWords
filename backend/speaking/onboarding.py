"""Authenticated onboarding responses and admin-only aggregate reporting."""
import base64
import json
import os
import re
from datetime import datetime, timezone
import boto3
from botocore.exceptions import ClientError

OPTIONS = [
 ['I am brand new','I know a few words','I can have a simple conversation'],
 ['Talk with family or friends','Travel and explore','Enjoy shows, music, and culture','Build everyday conversation skills'],
 ['I do not know where to start','I worry about making mistakes','I do not have much time','I forget what I learn','Something else'],
 ['Games and quests','Speaking practice','Short videos','A little of everything'],
 ['5 minutes a day','10 minutes a day','15 minutes a day','20+ minutes a day'],
 ['Yes, please','Sometimes','No, thanks']
]
LANGUAGES = {'ko','zh','es','fr','ja'}


def is_admin(claims):
    groups=claims.get('cognito:groups', [])
    if isinstance(groups, str):
        try:
            groups = json.loads(groups)
        except ValueError:
            # API Gateway HTTP APIs can flatten array claims as "[group1 group2]".
            groups = [part.strip('"\\\'') for part in re.split(r'[\s,]+', groups.strip('[]').strip()) if part]
        if isinstance(groups, str):
            groups = [groups]
    return isinstance(groups, list) and os.environ.get('ONBOARDING_ADMIN_GROUP', 'StarWordsAdmins') in groups


def handle(event,subject,claims):
    name=os.environ.get('ONBOARDING_TABLE')
    if not name: return 503, {'error':'Onboarding storage is not configured'}
    db=boto3.resource('dynamodb').Table(name)
    method=event.get('requestContext',{}).get('http',{}).get('method')
    try:
        if method=='POST':
            raw=event.get('body','')
            if event.get('isBase64Encoded'): raw=base64.b64decode(raw,validate=True).decode('utf-8')
            if len(raw.encode('utf-8'))>4096: return 400, {'error':'Invalid response'}
            data=json.loads(raw)
            if not isinstance(data,dict) or set(data)!={'language','answers'}: return 400, {'error':'Invalid response'}
            answers=data['answers']; language=data['language']
            if not isinstance(language,str) or language not in LANGUAGES or not isinstance(answers,list) or len(answers)!=len(OPTIONS) or any(not isinstance(a,str) or a not in OPTIONS[i] for i,a in enumerate(answers)):
                return 400, {'error':'Invalid response'}
            now=datetime.now(timezone.utc).isoformat(timespec='seconds')
            db.put_item(Item={'userId':subject,'language':language,'answers':answers,'updatedAt':now})
            return 200, {'saved':True}
        if method=='GET':
            if not is_admin(claims): return 403, {'error':'Administrator access required'}
            params=event.get('queryStringParameters') or {}; cursor=params.get('cursor')
            query={'Limit':100,'ProjectionExpression':'userId, #language, answers', 'ExpressionAttributeNames':{'#language':'language'}}
            if cursor:
                if not isinstance(cursor,str) or len(cursor)>256: return 400, {'error':'Invalid cursor'}
                query['ExclusiveStartKey']={'userId':cursor}
            response=db.scan(**query)
            counts={'languages':{},'answers':[{} for _ in OPTIONS]}; count=0
            for row in response.get('Items',[]):
                ans=row.get('answers'); lang=row.get('language')
                if lang not in LANGUAGES or not isinstance(ans,list) or len(ans)!=len(OPTIONS) or any(not isinstance(a,str) or a not in OPTIONS[i] for i,a in enumerate(ans)): continue
                count+=1; counts['languages'][lang]=counts['languages'].get(lang,0)+1
                for i,a in enumerate(ans): counts['answers'][i][a]=counts['answers'][i].get(a,0)+1
            return 200, {'count':count,'counts':counts,'cursor':response.get('LastEvaluatedKey',{}).get('userId')}
        return 405, {'error':'Method not allowed'}
    except (ValueError,TypeError,UnicodeError): return 400, {'error':'Invalid response'}
    except ClientError: return 503, {'error':'Responses could not be saved or loaded'}
