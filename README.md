# Lab 14 – API Testing and Structured Logging (CSC337)

The Express CRS API from Labs 1–8 was not in the lab folder, so this project contains a minimal CRS API
(courses CRUD, JWT login, roles student/teacher/admin, `createApp()` async) built to the contract Lab 14 assumes,
plus everything Lab 14 asks for.

## Run
```bash
docker start crs-mongo          # mongo:7 on 127.0.0.1:27017 (already created)
npm install
npm run seed                    # demo users teacher/student/admin@example.com, password123
npm test                        # Jest + Supertest  -> 27 passing
node scripts/buildCollection.js # writes postman/*.json
npm run test:api                # start server, wait for /health, run Newman, stop
```
`.env` (git-ignored) points at `crs_test`; `.env.example` shows the variables.

## Where each activity lives
| Activity | Files |
|---|---|
| 14.1 logger + correlation id | `src/utils/logger.js`, `src/middleware/correlation.js` (first middleware in `src/app.js`), data-layer log in `src/services/course.service.js`, `login failed` warn in `src/routes/auth.js`, error log in `src/app.js` |
| 14.2 Supertest matrix | `tests/courses.test.js` (13 tests: 4 success, 4 validation, 3 auth, 2 authz), `tests/helpers.js` |
| 14.3 Postman + Newman | `scripts/buildCollection.js` → `postman/crs.collection.json`, `postman/local.env.json` |
| 14.4 trace one request | `tests/tracing.test.js`, `trace-grep-output.txt` |
| 14.5 CI + Next.js contrast | `.github/workflows/api-tests.yml`, `npm run test:api`, `nextjs-contrast/` |
| Task 1 – 404 contract | `tests/task1.notfound.test.js` + Postman "Get course by code" (01_Success) and "Unknown course code" (02_Validation) |
| Task 2 – PATCH matrix | `tests/task2.patch.test.js` (200, 422 READ_ONLY_FIELD, 404, 403, + invalid value/mass assignment) + 5 Postman PATCH requests |
| Task 3 – redaction & levels | `tests/task3.logging.test.js` |
| Task 4 – CI gate | workflow file is ready; the red/green screenshots must come from a real GitHub run (see below) |

## Evidence (all produced by real runs)
* `npm test`: **6 suites, 27 tests passed.**
* Newman: **18 requests, 63 assertions, 0 failed, exit code 0.**
* Checkpoint "break one rule": allowing `student` on DELETE made exactly **1** test fail (the 403 authorization test); restored afterwards.
* Checkpoint "wrong expected status": Newman exited with code **1**.
* Checkpoint 14.1: `x-correlation-id: bad id!` was replaced by a fresh `req-<uuid>`; `trace-001`/`task4-…` ids are echoed unchanged.
* Task 3 grep for one traced request (`trace-grep-output.txt`):
```
{"level":30,...,"correlationId":"task4-fa23-bcs-001","method":"POST","path":"/api/v1/courses","msg":"request received"}
{"level":30,...,"correlationId":"task4-fa23-bcs-001","event":"db.course.saved","code":"TRC101","msg":"db: course persisted"}
{"level":30,...,"correlationId":"task4-fa23-bcs-001","method":"POST","path":"/api/v1/courses/","status":201,"durationMs":8,"msg":"request completed"}
```
(`task4-fa23-bcs-001` is a placeholder id taken from the roll number in your zip name; replace it with yours and re-run
`npm start 2>&1 | tee server.log`, the curl in the manual, and the grep for your own record.)

## Task 4 – what you still have to do
Push this folder as a GitHub repo (the workflow is at `.github/workflows/api-tests.yml`), push once with a deliberately
wrong assertion for the red screenshot, fix it and push again for the green one. I cannot take those screenshots.

## Written answers
**Why is `{{token}}` saved by a script in the login request?** Tokens expire and differ per user/run, so a script that
copies `accessToken` into the environment keeps every later request valid and the collection reproducible and runnable
headless in Newman. Pasting by hand would break after expiry and could leak a real token into the shared collection.

**Correlation id in a microservice system:** the next service receives it in a header and logs it, so one search joins
all logs of a single user request across services. **Never log:** passwords, tokens/Authorization headers, full card
numbers, other secrets/PII (pino `redact` is a safety net; the code also simply never logs them).
**Alert on:** `error` (50) and `fatal` (60) always; a rising rate of `warn` (40) such as repeated `login failed`
(brute force); and latency (`durationMs`) / 5xx rate from the completed-request lines.

**Viva**
* *Why `createApp()` instead of starting a server?* No port is opened, so tests are fast, can't collide on ports, and
  Supertest binds an ephemeral server itself; the app is just a function you can build fresh per test.
* *Why AsyncLocalStorage?* It carries the id through `await` boundaries so deep service/data code can log it without
  every function taking a `correlationId` parameter.
* *Why validate the client-supplied id?* Otherwise a caller could inject newlines/huge strings (log forging, log bloat);
  only `[A-Za-z0-9._-]{1,64}` is accepted.
* *Why test error codes, not only status numbers?* The error body is a contract clients branch on; many different
  failures share a status (e.g. 401 TOKEN_EXPIRED vs INVALID_TOKEN, 422 VALIDATION_FAILED vs READ_ONLY_FIELD).

## Notes
* Access log `path` is the route pattern (e.g. `/api/v1/courses/:code`), not the raw URL, to keep cardinality low;
  `/` routes show with a trailing slash (`/api/v1/courses/`).
* `/api/v1/_boom` exists only when `NODE_ENV=test` (used to prove the unhandled-error log line).
* The Next.js contrast is a plain-JS stand-in (`nextjs-contrast/`) because `crs-web` has no health route yet (Lab 15).
