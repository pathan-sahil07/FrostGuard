# Koding Hub · 2 minutes 45 seconds

Prepare a 360 px Chrome viewport, a fresh drill and a terminal with the README environment exports and SAM build complete. Use only fictional inputs. Rehearse date entry in the phone emulator.

**0:00–0:20** Tap Try a frost drill. “Two workers, four sheets, thirty minutes. Our nursery needs to know where to go first. Cover Chilli next. Two sheets, finish at 4:45. Start now or the second bed won’t fit.”

**0:20–0:45** Open Why and the baseline. “Tomato has the highest value. It uses 25 minutes and leaves five, so greedy stops at 120 points and ₹40,000 in planned coverage. Chilli and Brinjal fit exactly. That’s 140 points and ₹55,000. Points reflect our priorities. We can’t infer actual savings.”

**0:45–1:25** What if → change unused sheets to five → Preview. Show 140. Return to the fields, enter four and 16:20 on the same date → Preview. Still 140. Change to five again → Preview. “Only together do the extra sheet and ten minutes unlock Tomato plus Chilli. They need five sheets and 40 minutes, scoring 210 with ₹70,000 in coverage.” Discard.

**1:25–2:00** Bed done → Sheet torn. “Chilli stays covered. At 4:45 we have one usable sheet. Cabbage fits.” Tap Sheet added. “A replacement right now brings Brinjal back.” Tap Sheet torn again to restore one unused sheet without starting D, Advance 1 min, Sheet added. “At 4:46 we have two sheets but only fourteen minutes. Brinjal needs fifteen. Cover Cabbage.” Show exclusion text.

**2:00–2:35** Run `sh invoke-local.sh --skip-pull-image` on camera. “This is the open-source AWS SAM CLI running our Lambda handler locally in Docker. The API Gateway fixture passes through Mangum and FastAPI into the same optimizer.” Show the actual response and B,C. “Our interactive demo uses SQLite. DynamoDB conditional writes are configured for deployment.” If the command fails show the failure honestly. If deployed instead, show an actual invocation and matching version change as described in README.

**2:35–2:45** “The grower controls vulnerability, thresholds and deadline. Forecasts provide context. Our decision is which bed to cover before time runs out.”

## Submission draft

**FrostGuard — Koding Hub, Pathan Sahil and Buthamekala Bhumika**

A vegetable nursery can run out of either time or covers during a cold warning. FrostGuard gives the crew a sequence, the latest start and explanations for excluded beds. A torn or replacement sheet triggers a new decision while preserving completed work.

React, TypeScript and Tailwind provide the phone workflow. A pure Python optimizer behind FastAPI checks every subset of up to twelve beds. Stateless previews isolate experiments. SQLite persists local sessions. Our AWS SAM template routes API Gateway to a Mangum Lambda handler and specifies version-checked DynamoDB writes. Amplify build settings and Lambda logging support a future hosted version. No hosted deployment is claimed.

Automated tests reproduce 140 versus 120 points, the two-resource jump to 210, and the 4:45 versus 4:46 cutoff. Chrome testing at 360 px covers conflicting tabs, reload, input changes and failed forecasts. These results come from synthetic data. There are no field measurements, farmer interviews or savings estimates. The model assumes independent beds, interchangeable sheets, one sequential crew, integer INR values and grower-supplied estimates. It cannot predict crop survival or field temperatures.

**Credits and terms** — ChatGPT for planning and Codex for implementation, documentation and test assistance. React, Vite, Tailwind CSS, FastAPI, Pydantic, Mangum, pytest, ESLint and Prettier use MIT licences. TypeScript, Playwright, boto3 and AWS SAM CLI use Apache 2.0. Uvicorn and HTTPX use BSD licences. Python uses the PSF licence and SQLite is public domain. Preserve dependency notices when distributing. Optional hourly weather comes from [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). FrostGuard computes the displayed minimum and threshold alerts. The [free API terms](https://open-meteo.com/en/terms) limit use to non-commercial purposes below 600 calls per minute, 5,000 per hour and 10,000 per day. Confirm eligibility before promotional use or obtain a commercial licence. The drill sends no forecast request.

Local evidence — AWS SAM CLI 1.175.0 invoked the ARM64 Python 3.12 handler in Docker. The fixture returned HTTP 200 with 140 points. See sam-response.json.
