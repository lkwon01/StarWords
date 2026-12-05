# Days 1–6 live speaking practice

Speaking practice is available to every user who signs in through the existing Star Words Cognito user pool. API Gateway validates JWT issuer/audience before Lambda runs; requests without verified authorizer claims are rejected. No manual tester list is required.

## Lesson support and rollout

After completing Days 1–6, learners can choose Practice Speaking for that day's topic. The existing consent, English guidance, captions, mute/end controls, two-minute browser timer and shared daily quota remain in place. Day 7 is unchanged.

Deploy the backend **before** the updated frontend using the existing stack procedure below. Include `lessons.json` in the SAM build (it lives beside `lambda_function.py`). Old Day 1 requests that omit `day` continue to work. New requests send an integer day from 1 through 6 and only that day's vocabulary counts; unsupported days and mismatched vocabulary return 400. A frontend-only deployment will fail for Days 2–6 against the old backend.

## Update the existing deployed backend

1. Merge this PR and download the updated repository ZIP.
2. In AWS CloudShell, upload and extract it into a new directory. Open `backend/speaking` in that directory.
3. Copy the existing `samconfig.toml` from your previous speaking directory into the new one, or use `sam deploy --guided --region us-east-1` and re-enter the existing settings.
4. Run `sam build`, then deploy specifically to the existing stack: `sam deploy --stack-name starwords-speaking-demo-v2 --region us-east-1`. In guided mode, use that same stack name. Keep your existing Secret ARN, production origin, Cognito issuer and client ID. `AllowedUserSubs` is retained only to accept older saved configuration; it is ignored and may be blank.
5. Review the changeset: this should update the existing function/role rather than replace your quota table or API. Confirm only the expected changes. The template now omits reserved Lambda concurrency to match the successful CloudShell fix for your account.
6. Wait for UPDATE_COMPLETE. Copy/check the SpeakingEndpoint output. Updating the same stack should retain the API endpoint; keep GitHub variable SPEAKING_API_URL_PROD set to that endpoint.
7. Run Deploy Frontend PROD on main for the updated labels and error message. Backend deployment is essential: a frontend deployment or Lambda environment-variable change alone does not remove the old code's allowlist check.
8. Test with a newly signed-in account that was never on the tester list. Then verify anonymous requests still return 401 and five connection attempts per UTC day trigger 429 on the next attempt.

## Initial setup

Deploy `template.yaml` with AWS SAM in us-east-1. Supply OpenAISecretArn pointing to a Secrets Manager JSON secret containing OPENAI_API_KEY, FrontendOrigin=https://starwords.ai, and the existing Star Words Cognito issuer/client ID. Save the resulting SpeakingEndpoint in GitHub Actions repository variable SPEAKING_API_URL_PROD, then deploy the frontend. Never place the API key in a frontend variable or source code.

## Existing usage limits

- Five connection attempts per signed-in account per UTC day. Failed upstream attempts also consume a slot. The quota is enforced atomically in DynamoDB.
- The browser ends a session after two minutes. This remains a client-side timer, not a server-enforced duration or spending cap.
- API request throttling remains enabled. There is no longer a per-function reserved-concurrency setting.
- There is no application-wide dollar cap. More registered accounts can incur more usage; configure the speaking API key's enforced spend limit separately from the support key and monitor usage. AWS costs are separate.
- Audio goes to OpenAI after explicit microphone consent. Star Words does not save conversation audio or captions. Review the provider data settings, privacy disclosures and age-appropriate consent before inviting children.

## Validation

`python -m unittest -v test_tutor.py` checks anonymous denial, access by a new signed-in account without an allowlist entry, validation, secret isolation and quota enforcement. The PR workflow also runs the game tests, production build and SAM lint. Live AWS and microphone verification must follow deployment.

