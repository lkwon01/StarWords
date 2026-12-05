# Greetings & Names: private live tutor demo

This adds **Practice Speaking** to the Day 1 completion screen (both mission and Free Flight). It uses the just-completed session's recognition counts, including practice counts that are not persisted as course mastery. The optional tutor speaks Korean, listens to replies, and offers brief help with greetings, a pretend name and a pretend country. Listening stars, coins and unlocks are unchanged.

## What must be configured before this works

Frontend deployment alone does not deploy this backend. Until `VITE_SPEAKING_API_URL` is configured, the invitation opens a setup message and cannot request the microphone. The backend is a separate SAM stack, deliberately independent of the repository's older Terraform examples.

1. In AWS **Secrets Manager** in `us-east-1`, create an **Other type of secret** with a key/value entry named `OPENAI_API_KEY` and your OpenAI project API key as its value. Use the default Secrets Manager encryption key. Copy the secret's ARN, not its value. Never put the API key in a GitHub variable, frontend `.env`, issue, PR, or chat.
2. In **Cognito → User pools → us-east-1_o1vVtmsNk → Users**, open your own adult tester account and copy its **sub** attribute. Demo access is denied unless the signed-in user's sub is explicitly allowed. Do not use this demo for children until age-appropriate consent, privacy and service eligibility have been reviewed.
3. From a checkout of this branch in an AWS-authorized environment with the AWS SAM CLI installed, run:

   ```sh
   cd backend/speaking
   sam build
   sam deploy --guided --region us-east-1
   ```

   Use stack name `starwords-speaking-demo`. Supply `OpenAISecretArn` from step 1, `AllowedUserSubs` from step 2, and `FrontendOrigin=https://starwords.ai`. Keep the existing production Cognito issuer and client ID defaults. Review the IAM resources SAM proposes. This stack creates an authenticated HTTP API, a Lambda function with permission to read only the specified secret, and a quota table. It does not replace existing site infrastructure. If your AWS account cannot reserve two Lambda concurrency slots, adjust `ReservedConcurrentExecutions` with your account administrator.
4. Copy the stack output **SpeakingEndpoint**. In GitHub **Settings → Secrets and variables → Actions → Variables**, create repository variable **SPEAKING_API_URL_PROD** containing that endpoint URL. This is a public URL, not a secret. For a separate dev stack with the correct origin, use **SPEAKING_API_URL_DEV**. Existing sign-in is configured for the production origin, so test production with an allowlisted adult account first.
5. Merge the PR, then run **Deploy Frontend PROD** on `main`. The workflow inserts the endpoint at build time. Redeploy the frontend after changing the variable.
6. Sign in at `https://starwords.ai` in the same browser tab, open Vocabulary Practice, and complete **Greetings & Names**. Select **Practice Speaking**, read the microphone notice, check the consent box, and select **Start speaking**. Allow microphone permission. The AI introduces itself and should greet you in Korean. Try a fictional name and a pretend country. Audio controls are available if autoplay is blocked.
7. Verify mute/unmute, **End conversation**, navigation away, and switching tabs all stop microphone use. Verify a non-allowlisted account gets a private-demo message. No transcript or audio is saved by Star Words; OpenAI processes the audio under your API account's data settings. Review those settings and your site's privacy notice before broader access.

## Limits and operational checks

- Five connection attempts per allowlisted user per UTC day, atomically enforced in DynamoDB. An upstream failure consumes an attempt. No user audio, names or transcripts are written to the quota table or Lambda logs by this implementation.
- The normal browser UI disconnects after two minutes. This is a client-side demo limit, not a server-enforced spending limit; a modified client can bypass the timer. Do not broaden the allowlist into a public release without server-enforced call duration/concurrency and appropriate account-level cost controls. Monitor OpenAI usage and AWS costs.
- The fixed server-owned tutor prompt uses only validated Day 1 word IDs and bounded counts. Browser-reported progress is personalization input, not a trusted assessment or access entitlement.
- The conversation adapts live; the request to finish after three learner replies is an instruction to the model, not a guaranteed turn counter. Captions show the tutor's words; learner transcripts are not requested.
- 401: sign in again. 403: add the tester's correct Cognito sub. 429: daily attempt limit. 503: inspect secret ARN/JSON, IAM permissions and table configuration. 502: check model availability, OpenAI project credits and upstream health. Raw provider errors and credentials are not returned to the browser.
- Disable new sessions by removing the allowlist or endpoint variable and redeploying. Removing the variable requires a frontend rebuild; it does not terminate already connected calls.

## Validation

```sh
node --test frontend/games/korean-word-blaster/tests/speaking.test.js
cd backend/speaking
python -m unittest -v test_tutor.py
sam validate --lint
```

Tests mock the provider and microphone. A real billed voice call and mobile-browser microphone test still need to be completed after AWS setup.

Protocol references: [OpenAI Realtime WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc?api=realtime), [Realtime conversations](https://developers.openai.com/api/docs/guides/realtime-conversations).
