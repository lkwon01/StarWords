# Onboarding answers and learner insights

The quiz saves one latest response per signed-in Cognito subject, after returning from sign-in. It does not save guest answers to the server, record quiz starts or count sign-ups; reports cannot measure conversion. The browser displays an error if saving fails. The survey and privacy policy explain account-linked storage. No email addresses are saved in this table. Responses are stored until deleted; establish and communicate an appropriate retention and deletion process before production.

POST /onboarding/responses uses the API's existing Cognito JWT authorizer and takes exactly a supported language and six validated answers. The subject comes from the verified JWT, never from the request. GET /onboarding/responses returns only aggregated counts in pages of up to 100 records and requires the verified token's Cognito group `StarWordsAdmins`. Anyone else receives 403; anonymous callers must receive 401 from API Gateway. One DynamoDB row per subject makes retries and changes overwrite the existing response.

## Deployment - review carefully

1. Deploy the updated `backend/speaking` SAM template to the existing speaking stack using its existing parameters and a reviewed changeset. It adds a retained PAY_PER_REQUEST DynamoDB table, limited PutItem/Scan access and GET/POST routes to the existing authenticated API. Do not replace existing API, quota, or progress resources. Do not deploy unless all changes are understood.
2. Create a Cognito user-pool group named `StarWordsAdmins` if one does not exist, and add only the intended administrator account. Sign out and back in to obtain a token with group membership. Do not grant the group to learner accounts. Test a normal member receives 403.
3. Verify GitHub variables SPEAKING_API_URL_DEV/PROD contain their respective HTTPS speaking session endpoints. Deploy frontend only after backend; workflows derive the onboarding endpoint and generate onboarding-config.js. The development and production backends must use appropriately separated configuration and data.
4. Verify a new account completes onboarding, signs in, sees a successful save message and retains answers after refresh; test failed save is visible and can retry. Verify administrator totals and pagination, non-admin 403, anonymous 401 and that no identifiers appear in the API report. Verify sign-in and welcome-email attachment separately. Report scans incur DynamoDB read costs and scale with data size. Rapid page scans may be throttled by the existing API; monitor and replace scans with maintained aggregates before scaling.
5. Publish only after the privacy notice, admin membership, account/data deletion process, retention period and child-appropriate handling have been reviewed. Keep dev and prod data separate.

Standalone tests: `python3 backend/speaking/test_onboarding.py`. These use mocked storage and are not live AWS tests.
