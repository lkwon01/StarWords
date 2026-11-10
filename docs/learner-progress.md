# Mission 1 account progress

Mission 1 keeps its existing device-only practice and adds an explicit **Save to my account** action after completion. Reloading reads completion from the signed-in account. Completion is permanent in this release; replay resets practice without deleting the account record. The server stores one completion per Cognito subject and lesson, and does not accept a browser-supplied user ID. The first completion timestamp survives repeat or concurrent requests.

## Deployment prerequisites — feature is not live yet

`frontend/mission/shared/progress-config.js` deliberately has an empty API base URL. Until configured, the page explains that account progress is not connected, and browser practice still works. This PR does not deploy AWS resources or change production workflows/settings.

1. Confirm which AWS API and Terraform state own progress in the target environment. The repository contains both AWS/Python and separate IIS/.NET code, and the checked-in backend Terraform is not proof of the live API's configuration. Do not apply it to an existing API without checking state ownership and the plan. Existing backend deployment workflows reference another Terraform directory; this PR does not repair or run those workflows.
2. Review `backend/terraform` with the target environment's `project_name`, `environment`, and region. It now requires `progress_cognito_issuer` (the user-pool issuer), `progress_cognito_client_id` (public app client ID), and `progress_allowed_origins` (exact HTTPS frontend origins, no trailing slash). These are configuration, not secrets. Use a test user pool/client and origins if validating in a separate environment; its hosted sign-in callback must be allowed.
3. Plan and review the infrastructure changes before applying: both `GET /progress` and `POST /progress` must use the Cognito JWT authorizer, require the `openid` access-token scope, and send payload v2 events to the progress Lambda. CORS must allow `Authorization` and `Content-Type`. Never expose the updated Lambda through an unauthenticated alternate route. The handler trusts only API Gateway's verified authorizer context.
4. Deploy the reviewed handler and routes together. The table key remains `userId` plus `lessonId`; the Lambda needs `PutItem` and consistent `GetItem` on that table. Existing records from the old unauthenticated endpoint are untrusted and should be reviewed or isolated in a fresh test table; this feature does not migrate them.
5. Set `apiBaseUrl` to the reviewed HTTPS API Gateway base URL in `frontend/mission/shared/progress-config.js`. Do not guess a production URL from the profile API. Existing frontend deployment workflows copy the mission and shared modules as static files, which this implementation supports.
6. Validate with two test accounts before release. The README now names starwords.ai, but checked-in home-page/callback authentication still restricts sign-in to https://starwordskorean.com. Resolve that domain migration and review Cognito callback/origin configuration before testing account progress on starwords.ai or development origins. No production user data or AWS credentials were used in local tests.

## Verification

From the repository root:

```sh
python -m venv .venv
.venv/bin/pip install -r backend/requirements-test.txt
.venv/bin/python -m unittest discover -s backend/tests -v
node --test frontend/tests/progress-client.test.mjs
.venv/bin/python -m playwright install chromium
.venv/bin/python frontend/tests/mission-progress.browser.py -v
npm ci
npm run build
```

Use `CHROMIUM_PATH=/usr/bin/chromium` for an existing system browser. Browser tests serve the static site locally, mock the identity provider and API, and use test data only. They check actual mission controls, explicit saving, refresh, replay, account separation, failures/retry, sign-out/sign-in, and the unconfigured state. Handler tests use an atomic in-memory DynamoDB substitute; they do not prove a deployed AWS authorizer/IAM policy is correct.

Before release, confirm with real test identities that: no token/expired token is rejected at the gateway; Alice can complete once and reload after a new sign-in; Bob cannot see Alice's completion or supply her ID; concurrent completion leaves one record; offline/denied writes never show a successful account save. Confirm the Lambda logs do not expose tokens or lesson personal input. Only lesson ID, completion, identity key, and server timestamp are stored; generated names/phrases stay in browser practice storage.

## API

- `GET /progress` (optional `lessonId=mission-1`): returns `lessonId`, `completed`, `completedAt` (null if not complete).
- `POST /progress`: body exactly `{"lessonId":"mission-1","completed":true}`; returns the same record shape.
- Both require a Cognito access token in `Authorization: Bearer …`; the verified `sub` owns the record. Unsupported lesson IDs, ownership fields, and resets are rejected.

The app is not an assessment system: a learner can self-report completion. It does not grade speech, synchronize unfinished practice or names between devices, or track Missions 2–7 yet. Device practice may be visible to other people sharing the browser; the account panel reports only the current signed-in account, and copying device completion into an account always requires the explicit save action.
