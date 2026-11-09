# Mission progress v1 — draft integration notes

## Scope
- A signed-in learner can open `/progress.html`, view all seven missions, mark a mission completed, and see saved completion state.
- Completion is manual; it is not a claim that lesson activities have been verified.
- Existing Cognito OIDC session from `frontend/main.js` supplies the access token.
- No localStorage progress data: DynamoDB is the source of truth.
- This branch does not deploy infrastructure or alter production.

## Required AWS setup before end-to-end testing
1. Create DynamoDB table `StarWordsMissionProgress` with partition key `userId` (String) and sort key `missionId` (String). Enable on-demand capacity.
2. Deploy `backend/progress/handler.py` as a Python Lambda with `boto3` available and environment variable `PROGRESS_TABLE=StarWordsMissionProgress`.
3. Grant Lambda only `dynamodb:Query` and `dynamodb:UpdateItem` for this table.
4. Create API Gateway HTTP API routes `GET /progress` and `PUT /progress/{missionId}` to that Lambda. **Require a Cognito JWT authorizer on both routes**, validating the same user pool and client used by `frontend/main.js`. Never expose unprotected routes. The Lambda requires `requestContext.authorizer.jwt.claims.sub`.
5. Configure CORS for the actual frontend origin(s), `GET, PUT, OPTIONS`, and `Authorization, Content-Type`. Do not use wildcard origins with credentials.
6. Add `<script>window.STARWORDS_PROGRESS_API = "https://YOUR_HTTP_API_HOST";</script>` immediately before the module script in `frontend/progress.html`. Use a separate dev endpoint in dev and production endpoint only after approval.
7. Deploy frontend to **development** first. Verify a signed-in user can mark a mission, refresh and retain state, and that a second user cannot read or change the first user's records.

## API
- `GET /progress` returns `{"completed":[{"missionId":"mission-1","completedAt":"ISO timestamp"}]}`.
- `PUT /progress/mission-1` returns `{"missionId":"mission-1","completed":true}`.
- Unknown IDs are rejected. Repeated PUTs preserve the original completion timestamp.
- Identity is read exclusively from verified API Gateway JWT claims; the client never supplies a user ID.

## Tests
- Unit tests: `python -m unittest discover -s backend/progress -p 'test_*.py'`
- Dependencies: Python, `boto3`, `botocore`.
- Manual integration tests after AWS configuration: unauthenticated 401; valid login; mark complete; refresh; repeat PUT; different account isolation; expired token; API outage; CORS.
- **Not yet validated against AWS**: this branch requires infrastructure wiring and a development deployment.

## Limitations / next steps
- The repository's homepage restricts Cognito login to `https://starwordskorean.com`; the README advertises `starwords.ai` and `dev.starwords.ai`. Resolve which origin should own login before enabling development sign-in.
- The callback page and homepage currently reference different `/users/me` API hosts. Verify existing auth flow independently before rollout.
- Future improvement: mark progress automatically from verified mission completion events rather than allowing manual marking.
