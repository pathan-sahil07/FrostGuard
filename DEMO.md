# FrostGuard · 2 minute 45 second voiceover

Suggested two-person script for the edited demo. The screen cues are silent. Each row lasts 11 seconds. For a new voiceover, mute the existing synthetic narration and leave a short pause before each cut.

## Bhumika · The first decision

| Time | Screen cue | Narration |
| --- | --- | --- |
| 0:00–0:11 | Home → Try a frost drill | We’re Koding Hub. Imagine frost is coming. You’ve got four nursery beds, four sheets and half an hour. Which bed do you cover first? |
| 0:11–0:22 | Cover Chilli next | FrostGuard says start with Chilli at four thirty. Two workers need fifteen minutes and two sheets. That leaves time for one more bed. |
| 0:22–0:33 | Open Why? | Why Chilli? The grower estimates its value at thirty thousand rupees. With high vulnerability and priority one, that gives it ninety planning points. |
| 0:33–0:44 | Highest value first | Tomato is worth the most. But it takes twenty-five minutes. Nothing else fits in the last five, so we finish with one hundred and twenty points. |
| 0:44–0:55 | Schedule → What if? | Our solver checks every combination. Chilli and Brinjal fit exactly. Together they score one hundred and forty points, covering crops valued at fifty-five thousand rupees. |

## Sahil · What changes the plan?

| Time | Screen cue | Narration |
| --- | --- | --- |
| 0:55–1:06 | Five sheets, original start | Let’s try a fifth sheet. The plan stays the same. We have enough material for Tomato and Chilli, but we’re ten minutes short. |
| 1:06–1:17 | Four sheets, start at 4:20 | What if we start ten minutes earlier instead? Now we have enough time, but those two beds still need five sheets. We have four. |
| 1:17–1:28 | Five sheets at 4:20 → Discard | Change both and Tomato plus Chilli win with two hundred and ten points. That’s seventy thousand rupees in planned coverage. Let’s discard the simulation. |

## Bhumika · The torn sheet

| Time | Screen cue | Narration |
| --- | --- | --- |
| 1:28–1:39 | Bed done | Back in the original drill, we finish Chilli at four forty-five. Its two sheets stay in place. We have two left for Brinjal. |
| 1:39–1:50 | Sheet torn | One unused sheet tears. Brinjal needs two, so FrostGuard switches to Cabbage. It needs just one sheet and ten minutes. |
| 1:50–2:01 | Sheet added | A replacement arrives immediately. Brinjal fits again, with exactly fifteen minutes left. Now watch what happens if that sheet arrives one minute later. |
| 2:01–2:12 | Sheet torn → Advance 1 min → Sheet added | We replay the shortage. At four forty-six, both sheets are available, but only fourteen minutes remain. Cabbage wins again. Chilli stays covered. |

## Sahil · AWS execution and closing

| Time | Screen cue | Narration |
| --- | --- | --- |
| 2:12–2:23 | SAM command and invocation log | Here’s the actual AWS SAM command. It runs our Lambda handler locally in Docker, using an API Gateway event with the original drill inputs. |
| 2:23–2:34 | HTTP 200 and JSON result | The response shows beds B and C with one hundred and forty points. The app saves progress in SQLite. This preview needs no database. |
| 2:34–2:45 | Return to the recommendation | Planning points reflect the grower’s priorities. They can’t predict savings. FrostGuard answers one practical question. With the time and sheets left, what should we cover next? |

## Reproduce the AWS segment

Complete the [local SAM setup](README.md#local-aws-tooling) first. With the runtime image cached and jq installed, run this from the repository root.

```sh
sh invoke-local.sh --skip-pull-image | jq -c '{statusCode, plan: (.body | fromjson | {ids, points, value})}'
```

The helper invokes SAM from a temporary copy of the built bundle. The video shows the equivalent command inside that bundle, selected log lines and the compact response. Waiting time is shortened. Each invocation generates a fresh request ID. Check for HTTP 200, B and C, 140 points and ₹55,000. The recording demonstrates local emulation. No hosted deployment is claimed.

See the [submission writeup](SUBMISSION.md) for credits and limitations.
