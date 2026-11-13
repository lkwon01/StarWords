# Lucky Paws — DEV-only shared team draw

**Status: code prepared, not deployed.** This feature is independent of StarWords sign-in and production resources. Never use the production DynamoDB Users table.

## AWS setup (us-east-1)

1. Create a separate DynamoDB on-demand table named `LuckyPawsDev` with partition key `pk` (String). Disable public access; DynamoDB is accessed only via Lambda's IAM role.
2. Create a Python 3.12 Lambda function from `lambda_function.py`, handler `lambda_function.handler`. Environment variables:
   - `TABLE_NAME=LuckyPawsDev`
   - `ALLOWED_ORIGIN=https://dev.starwords.ai`
3. Give the Lambda execution role least-privilege permissions scoped to this table: `dynamodb:Scan`, `dynamodb:GetItem`, `dynamodb:UpdateItem`. The seeding operator separately needs `dynamodb:PutItem`.
4. Configure an HTTP API in API Gateway with `GET /leaderboard` and `POST /draw` integrated to the Lambda. Configure CORS origin `https://dev.starwords.ai`, methods GET, POST, OPTIONS, and header Content-Type. Avoid duplicating CORS headers if API Gateway manages them.
5. Update `frontend/lucky-paws/index.html`: replace `REPLACE_WITH_DEV_API_URL` with the deployed HTTP API base URL (no trailing slash). Then merge this feature and let DEV GitHub Actions deploy. **Do not merge until the API is ready.**
6. Create a local `names.txt` with 14 display names/initials, one per line. Run `python backend/lucky_paws/seed.py --table LuckyPawsDev --names names.txt` from an environment with boto3 and authorized AWS credentials. Store the printed codes privately and share *one code per person*, never the full list in chat or the website.
7. Test with two browsers: the first draw appears in both leaderboards within 5 seconds, repeating a code returns the same score, and a bogus code cannot add an entry.
8. To reset, use an administrator-only process to delete or recreate participant records and generate fresh codes. **No public reset endpoint**.

## Fairness and limitations
- The server uses `secrets.randbelow(1000)+1` and conditional DynamoDB writes. A code is permanently associated with one random draw; repeating it never rerolls.
- Possession of a code authorizes that participant's draw. Send each code privately; it does not prove the participant's identity if forwarded.
- Scores may tie; agree on a tie-breaker (e.g. a separate supervised draw) before starting.
- All participant names and scores on the public leaderboard are visible to anyone with the game URL. Use initials, avoid internal or sensitive team information, and follow employer policies.
- DynamoDB Scan and public API calls have costs; use API Gateway throttling, AWS Budgets alerts, and optionally AWS WAF if needed. The API has no built-in public auth, so it is suitable only for non-sensitive scores.
- The index polls the API every 5 seconds. Consider increasing the interval for a larger audience.
- This repository does not have AWS infrastructure deployment access through GitHub alone. The backend must be provisioned separately before the shared board works.
