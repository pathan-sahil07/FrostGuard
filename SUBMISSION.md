# FrostGuard — A cover plan before frost

[Demo video](https://youtu.be/8IS3OFzNE8E) · [GitHub repository](https://github.com/pathan-sahil07/FrostGuard)

**Koding Hub · Pathan Sahil and Buthamekala Bhumika · AWS Winter Hacks 2026**

At 4:30 pm a vegetable nursery crew has four sheets and thirty minutes to cover four beds. The highest-value bed takes twenty-five minutes. If they cover it first, they cannot finish a second bed. FrostGuard tells the crew what to cover next, when they must begin and what to do if a sheet tears.

## How it works

The grower estimates crop value, cold vulnerability, priority, sheets and whole-crew minutes for each bed. The Python optimizer checks every subset of up to twelve beds against time and sheet limits. It maximizes grower-defined planning points, then favors shorter plans, fewer sheets and alphabetical IDs. The phone interface shows the schedule, excluded beds and a highest-value-first comparison. What-if previews leave completed work unchanged.

The fictional drill demonstrates three decisions.

- Chilli and Brinjal fit exactly, scoring 140 points with ₹55,000 in planned coverage. Tomato alone scores 120 with ₹40,000.
- A fifth sheet or ten extra minutes alone leaves the plan unchanged. Together they unlock Tomato and Chilli for 210 points and ₹70,000 in planned coverage.
- After Chilli, a tear leaves one sheet for Cabbage. A replacement at 4:45 lets Brinjal fit. At 4:46 Brinjal needs fifteen minutes and only fourteen remain.

## AWS and testing

We used AWS SAM CLI and Docker to invoke the Python 3.12 Lambda handler locally. An API Gateway event passes through Mangum and FastAPI to the same stateless preview used by the app. It returned HTTP 200 with B and C, 140 points and ₹55,000. Run the commands in README.md to reproduce the result. The interactive demo uses React, TypeScript, Tailwind and SQLite. The SAM template and Amplify settings describe a future hosted version. Cloud deployment and DynamoDB operations remain unverified.

Six Python tests and three Chrome tests passed, including a 360 px viewport, conflicting updates in two tabs, a double tap, reload after a tear, editing crew durations in collapsible beds and weather failure. We also checked live hourly forecast retrieval using example coordinates. This is a software demonstration with synthetic nursery inputs. No field validation or savings measurements are claimed.

## Limits and credits

One crew works sequentially. Beds are independent and all-or-nothing. Sheets are interchangeable. Points express preferences and cannot predict survival or financial savings. Regional forecasts can differ from bed temperatures. Growers supply thresholds and decide whether to change the plan.

FrostGuard uses the MIT license. ChatGPT supported planning and Codex assisted implementation, tests, documentation and demo production. The video uses app captures, selected local SAM output and synthetic macOS narration.
**Credits and terms** — React, Vite, Tailwind CSS, FastAPI, Pydantic, Mangum, pytest, ESLint and Prettier use MIT licences. TypeScript, Playwright, boto3 and AWS SAM CLI use Apache 2.0. Uvicorn and HTTPX use BSD licences. Python uses the PSF licence and SQLite is public domain. Preserve dependency notices when distributing. Optional hourly weather comes from [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). FrostGuard computes the displayed minimum and threshold alerts. The [free API terms](https://open-meteo.com/en/terms) limit use to non-commercial purposes below 600 calls per minute, 5,000 per hour and 10,000 per day. Confirm eligibility before promotional use or obtain a commercial licence. The drill sends no forecast request.
