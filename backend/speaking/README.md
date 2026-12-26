# Days 1–6 live speaking practice

## Unofficial Korean speaking check

The Korean roadmap and Korean Flight Academy link to a separate, experimental five-minute speaking check. It uses the same authenticated Realtime voice service, existing daily quota and microphone consent. Audio is sent to OpenAI during the session; the app does not store audio or transcripts. The check does not create lesson progress records. Results are spoken and displayed in the session only; they are not saved.

After at least three detected speech turns, learners can request feedback. STAR uses an ILR-style 0–2 range only as a tentative, unvalidated practice estimate, and may say there is insufficient evidence. It must not claim an official ILR or ACTFL rating. Avoid using the result for admissions, employment or other high-stakes decisions. Evaluate prompt quality and possible bias with qualified Korean-language raters before broader use.

Deploy the backend to the existing SAM stack using the existing configuration before deploying the frontend. The frontend requires a `mode: speaking_check` acknowledgement and fails closed against an older backend. The check shares the existing five-attempt-per-account UTC daily quota; there is no global spending cap. Test a signed-in user with microphone consent, at least three responses, feedback, silence, unsupported/denied microphone, quota exhaustion and an older backend. Verify privacy disclosures and age-appropriate consent for your audience before release.


Speaking practice is available to every user who signs in through the existing Star Words Cognito user pool. API Gateway validates JWT issuer/audience before Lambda runs; requests without verified authorizer claims are rejected. No manual tester list is required.

## Lesson support and rollout

After completing Days 1–6, learners can choose Practice Speaking for that day's topic. The existing consent, English guidance, captions, mute/end controls, five-minute browser timer and shared daily quota remain in place. Day 7 is unchanged.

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
- The browser ends a session after five minutes. This remains a client-side timer, not a server-enforced duration or spending cap.
- API request throttling remains enabled. There is no longer a per-function reserved-concurrency setting.
- There is no application-wide dollar cap. More registered accounts can incur more usage; configure the speaking API key's enforced spend limit separately from the support key and monitor usage. AWS costs are separate.
- Audio goes to OpenAI after explicit microphone consent. Star Words does not save conversation audio or captions. Review the provider data settings, privacy disclosures and age-appropriate consent before inviting children.

## Validation

`python -m unittest -v test_tutor.py` checks anonymous denial, access by a new signed-in account without an allowlist entry, validation, secret isolation and quota enforcement. The PR workflow also runs the game tests, production build and SAM lint. Live AWS and microphone verification must follow deployment.


## Account speaking progress and dashboard

The flight academy home now has **My progress**. Speaking records follow the signed-in learner across devices. Listening recognitions/stars are explicitly labelled as device-local; wallet, unlocks and past guest progress are not uploaded or migrated. Historic speaking activity before this update cannot be reconstructed.

The browser records a session only after the tutor connects and detects learner speech. On End conversation, navigation, timeout or connection cleanup it submits practice duration (from first speech, capped at 300 seconds). This is participation telemetry, not proof of pronunciation or mastery. No audio/transcripts are stored. Browser closure/network loss can prevent the best-effort save; save failures are shown when the page remains open.

**Deploy the full SAM stack for this update. Editing Lambda code alone is insufficient.** Run `sam build` and `sam deploy --stack-name starwords-speaking-demo-v2 --region us-east-1` with the existing samconfig parameters. The changeset must add PracticeProgress, the PRACTICE_TABLE environment variable, table IAM permissions, GET/POST /speaking/progress routes and GET in CORS. Preserve the existing API, Cognito settings, quota table and secrets. Then deploy the frontend.

The dedicated DynamoDB table partitions by the Cognito JWT subject, never a client-supplied user ID. Server-created session IDs bind each practice to its owner and day. Completion plus daily aggregates are transactional and idempotent. The server bounds durations by elapsed session time; records must finish within ten minutes. Session metadata expires after one day; per-day account aggregates persist, and the table is retained on stack deletion. The five-attempt daily voice quota remains shared across days.

After rollout: verify another signed-in browser sees the same speaking totals; a different account sees none of those records; ending without speaking counts nothing; repeating a save counts once. Anonymous progress requests must return 401. Real microphone and deployed AWS checks remain necessary.

## Five-minute session update

Update the speaking backend before deploying the five-minute frontend. Both `lambda_function.py` and `tracking.py` changed: the tutor continues beyond three replies, and tracking accepts up to 300 seconds. An older tracking backend rejects saves above 120 seconds. The existing SAM stack procedure above deploys both files together. Existing saved progress is preserved.

## Daily activity reports

My progress includes a Daily activity report: choose a local-calendar date range (up to 92 days), review activities grouped by day with counts and session-time totals, and download all matching rows as UTF-8 CSV. The initial range is the last 30 days. Results are paginated server-side in batches of 50 and all pages are loaded before displaying totals or enabling download. Dates/time in the report and CSV use the viewing device's time zone.

New completed speaking sessions now write a durable activity record in the same transaction as their existing aggregate update and completion marker. New listening missions request an account-owned session when they start and save an activity only on completion, including lesson, session duration, recognition result and listening stars. Signed-out play remains available and is not uploaded later. Listening history includes Day 7 and Free flight completions; the game's wallet, unlocks and listening mastery remain browser-local. Durations include pauses, so totals describe session time, not active speech or learning mastery. Listening sessions can last up to four hours; longer/expired sessions are rejected.

History is separate from the one-day temporary session records and has no TTL. Earlier sessions are not backfilled. Client retries use the same session ID and cannot create duplicate completed activities. No audio, transcripts or user-supplied personal details are stored. A closed page or network failure can still prevent a save; the result page reports failed listening saves without affecting device progress.

Deploy `tracking.py` via the existing SAM stack **before** deploying the frontend. Reuse the existing samconfig and stack name `starwords-speaking-demo-v2`. The existing PracticeProgress table, IAM permissions and GET/POST progress routes are sufficient; no table replacement, new environment variable or API path is needed. `sam build` then `sam deploy --stack-name starwords-speaking-demo-v2 --region us-east-1` deploys the update. Then run Deploy Frontend PROD on main.

Verify with signed-in test accounts: complete a listening mission and a speaking session; inspect daily totals; reload from a second browser; compare CSV rows and duration to the report; confirm a different account cannot read those activities. Empty date ranges should show no activity, and invalid ranges should be rejected.

## Mandarin Day 1

Mandarin now shares the authenticated speaking/progress routes. Requests send `language: zh` (or the GET query `language=zh`); omitted language still means Korean. Deploy the new `courses.py` and `mandarin-lessons.json` with the updated function/tracking modules through the existing SAM stack before deploying frontend. No new table, environment variable, permission or route is needed. Mandarin supports Day 1 only. Server-issued sessions bind language and day, and Mandarin summary/history keys are namespaced separately from legacy Korean keys. Both courses share the existing five-attempt daily voice quota. See frontend/games/mandarin-word-blaster/README.md for the lesson, audio regeneration and rollout checks.


## Spanish Day 1

Spanish uses `language: es` on the existing authenticated speaking/progress routes. Requests without a language still use Korean. Deploy `lambda_function.py`, `courses.py`, and `spanish-lessons.json` together through the existing SAM stack before deploying the frontend. No table, IAM permission, route, environment variable, or quota increase is needed. Spanish supports Day 1 only; vocabulary counts are validated against server-owned Spanish content. Spanish summary and history keys use `course#es#`; Korean and Mandarin records retain their existing keys. All three languages share the existing daily voice quota.

Run `sam build` and `sam deploy --stack-name starwords-speaking-demo-v2 --region us-east-1` with the existing saved parameters in AWS CloudShell. After the stack completes, run Deploy Frontend PROD on main. The frontend build/deployment workflows include the Spanish game entry.

Spanish listening uses device speech synthesis, preferring es-MX and falling back to another Spanish voice. Missing voices show a retry message with device-setting guidance; the game never substitutes Korean or Mandarin. English instructions use English speech. No microphone or OpenAI request is needed for listening. Optional AI practice/check retains the existing consent, sign-in, captions, timer, and quota. Verify real audio and a signed-in speaking session after deployment; automated tests use offline mocks.

## French Day 1

French uses `language: fr` and a server-owned `french-lessons.json` on the existing authenticated speaking/progress endpoints. It supports Day 1 only. Deploy the updated `lambda_function.py`, `courses.py`, and lesson JSON through the existing SAM stack before the frontend. Existing Korean, Mandarin, and Spanish records keep their keys; French records use `course#fr#`. No new database, permission, API route, environment variable or quota increase is required. All four courses share the existing daily voice-attempt quota.

Use the saved configuration with `sam build` then `sam deploy --stack-name starwords-speaking-demo-v2 --region us-east-1`. After completion, run Deploy Frontend PROD on main. Frontend DEV and PROD packaging includes the compiled French entry. Device speech prefers fr-FR and falls back to another French voice; missing voices show device-setting guidance instead of substituting another language. The grammar guide focuses on subject–verb–object order, masculine/feminine forms, and present, past, and future tense.

Automated tests cover content alignment, voice selection, progress isolation, session validation and prompts using offline mocks. Verify real device audio and a signed-in voice session after deployment.


## Japanese Day 1

Japanese uses `language: ja` and server-owned `japanese-lessons.json` on the existing authenticated speaking/progress endpoints. It supports Day 1 only. Deploy updated `lambda_function.py`, `courses.py`, and lesson JSON through the existing SAM stack before the frontend. Japanese summary/history keys use `course#ja#`; all existing language keys remain unchanged. No new table, permission, route, environment variable or quota increase is needed. All five courses share the existing daily voice quota.

Use the saved configuration with `sam build` then `sam deploy --stack-name starwords-speaking-demo-v2 --region us-east-1`. After completion, run Deploy Frontend PROD on main. DEV and PROD packaging include the compiled Japanese entry. Device listening prefers ja-JP, falling back to another Japanese voice; missing voices show device-setting guidance instead of substituting a different language. Japanese labels/examples include romaji and English meanings. The grammar PDF explains subject–object–verb order, particles, tense, time/place and connectors, and notes the absence of grammatical noun gender. No Japanese YouTube playlist is linked until one is supplied.

Automated checks use offline mocks for speaking and account progress. Verify actual device speech, microphone consent, and a signed-in tutor/check session after deployment.
