# FrostGuard · Koding Hub

[Watch the demo on YouTube](https://youtu.be/8IS3OFzNE8E) · [Submission writeup](SUBMISSION.md)

AWS Winter Hacks 2026. Proposed ownership for review — Pathan Sahil takes the optimizer, API and AWS setup. Buthamekala Bhumika takes phone UX, usability testing and demo production. These are suggested responsibilities.

## macOS

From the project folder, use Python 3.12, Node 24 with npm and Chrome. With Homebrew if needed, run `brew install python@3.12 node@24` and `export PATH="$(brew --prefix node@24)/bin:$PATH"`.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.lock
npm ci
.venv/bin/python -m uvicorn api.main:app --port 8741
```

In a second terminal in this folder run `npm run dev`. The default frontend port is 5174 and the API port is 8741. Open http://localhost:5174 and try the drill. Both servers must stay up. No cloud credentials or forecast connection needed. Stop each with Control-C. Reset forgets the tab token and leaves the old database record intact. Use fictional inputs only for public demos. DB and ORIGIN are shell variables, Vite reads VITE_API_URL from .env. Leave TABLE unset locally.

```sh
.venv/bin/python -m pytest -q
npm run lint
npm run build
npx playwright test phone.spec.js
curl -s http://localhost:8741/preview -H 'Content-Type: application/json' -d @drill.json
```

Chrome test requires both servers. It copies the same session token into another tab to test conflicts. New independent tabs use separate sessions. For a usability check ask a teammate to find the latest start, explain why A loses and recover after a tear without prompts. Record confusion before changing labels.

## Architecture and API

```text
React / TypeScript / Tailwind (Vite locally or Amplify Hosting)
  |-- optional coordinates --> Open-Meteo hourly forecast
  +-- JSON --> Vite proxy /api or API Gateway HTTP API
                  |
             Uvicorn or Lambda via Mangum
                  |
               FastAPI + Pydantic --> pure solve(plan, now)
                  |
               get / save --> SQLite or DynamoDB
                               Lambda stdout --> CloudWatch
```

See http://localhost:8741/docs for schemas and drill.json for complete input. Times are epoch seconds displayed in IST. Sheets means unused inventory. Completed IDs never enter the optimization. For a future start use the later of start and current time. Subtract the buffer and floor to whole minutes. Live reads use server seconds and the active view polls every 30 seconds. Mark work done when actually complete. No in-progress reservation. The drill advances by estimated duration.

- POST /preview accepts the full plan and returns ids, points, value, schedule, minutes, spare, left, excluded and baseline. No storage access.
- POST /plans accepts a fresh plan with empty done and returns token, plan, result and version 1. Keep token private.
- GET /plan and POST /events require Authorization Bearer token. Events use JSON like `{"id":"12d2d4bc-ffcd-4a2a-a662-bfe8640759bb","version":1,"kind":"done","bed":"B"}`. Kinds include tear, add, advance (one simulated minute), done and apply (include full plan). Apply preserves completed records and requires a fitting task. Use Start now to remove a deferred start. Earlier drill starts are preview only.
- Retry the identical event ID and version after an uncertain response. The latest 256 IDs return current state on replay. Older stale versions receive 409. Reload before deciding again. A conditional write replaces the snapshot and ID list together. No user accounts, permanent event audit, record expiry or abuse controls. Add authentication, quotas and retention before real use.

At most 4096 subsets. Rank by descending integer thousandths of points (INR × weight × priority), then ascending minutes, sheets and sorted IDs. Divide only for display. Sort chosen tasks by descending score then ID. Latest starts shift the sequence by all spare time. Greedy takes the highest-value bed that fits, ignoring interactions. Totals refer to remaining planned coverage.

## Local AWS tooling

Start Docker Desktop with Linux containers, ARM64 support, project folder sharing and internet for first image pulls. Keep SQLite running separately. No deployment needed.

```sh
python3.12 -m venv .samcli
.samcli/bin/pip install aws-sam-cli==1.175.0
export SAM_CLI_TELEMETRY=0 AWS_DEFAULT_REGION=ap-south-1 AWS_EC2_METADATA_DISABLED=true
export DOCKER_HOST="unix://$HOME/.docker/run/docker.sock"
.samcli/bin/sam build
sh invoke-local.sh
```

Expect statusCode 200 and a JSON string body with ids B,C, points 140, value 55000, spare 0, left 0 and baseline A 120. Only invoke preview locally through SAM. No local DynamoDB is required. This is Lambda emulation.

## Deployment and cleanup after approval only

1. Review costs and configure a temporary AWS CLI profile with deployment permissions. Create an Amplify Hosting app connected to an approved source branch. Record its exact HTTPS branch origin without trailing slash. Use Node 24 and amplify.yml.
2. After SAM build run `.samcli/bin/sam deploy --guided --stack-name frostguard --region ap-south-1`. Enter the branch origin for Origin, allow IAM creation and inspect changes before confirming. HTTP routes are public with app-level bearer checks on saved plans. Restrict public access before handling real data. Lambda has table GetItem/PutItem and basic logging. Never expose AWS credentials to Vite.
3. Set Amplify VITE_API_URL to the Endpoint output without trailing slash and rebuild. Run a fictional drill. Compare the Plans item v before and after Bed done with the plan version line and invocation ID in the Lambda CloudWatch log group. Hide pk and tokens when recording.
4. Delete the Amplify app and disconnect its repo. After backing up anything needed, run `.samcli/bin/sam delete --stack-name frostguard --region ap-south-1`. Verify the table, API, function, deployment artifacts and associated CloudWatch log group are gone. Remove retained project logs separately. Keep shared resources.

See [demo and submission](DEMO.md).

The direct Documents mount timed out here. The helper copies just the built Lambda bundle to a unique /private/tmp directory and runs SAM against that template. It leaves the temporary copy for inspection. Once the runtime image is cached, run `sh invoke-local.sh --skip-pull-image` as verified on this Mac. [Captured response](sam-response.json) is from local SAM, request d95ba73f-3934-4c35-bf42-1dc4a6ad5d48.

## License

FrostGuard is licensed under the [MIT License](LICENSE).

## Final local checks · 18 December 2026

See [submission text](SUBMISSION.md) and [demo guide](DEMO.md). Six Python tests, three Chrome tests, TypeScript, ESLint and the production build passed. A separate live forecast check at 28, 77 returned hourly readings in Chrome. Tests use mocked weather for repeatability. When server time changes a recommendation during work, open “Finished a different bed?” to record the bed actually covered.

The latest local SAM capture used request 71e71bcd-4db5-4aca-ba94-ccf65c9adf69 and reproduced the same HTTP 200 result. At 2:12 the narrated local demo shows the SAM command and selected lines captured from its execution. The command uses jq to display the HTTP status, bed IDs, points and value. The edited recording compresses waiting time. Keep the video private until reviewed. No cloud services were deployed.
