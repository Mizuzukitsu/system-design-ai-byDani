# L01 review

This milestone covers the course shell and **What does a model learn?** on `Lesson-1`. The user requested L01 first. Other units and mock interviews have searchable catalogue previews only. The supplied C04 HTML study remains a separate reference exercise.

## Run locally

Use Node 22.18+ and npm in a clean checkout. Run `npm ci`, then `npm run dev`. The start route is `#/learn/L01/predict`. Run `npm run build` for the static site in `build/` and an independent offline file at `build/L01.html`. Use `npm test` for the state and fixture checks.

For the browser suite, install PyYAML, jsonschema and Playwright in a Python environment. Install Playwright Chromium or set `CHROMIUM_PATH` to an existing executable. Run these commands from the repository root after building.

```sh
python3 checks/verify.py
python3 checks/study_browser.py
python3 checks/lesson_browser.py
```

The last command checks the production site on a temporary loopback server and the standalone file. It refreshes the screenshots and [build report](results.json). Use arrows to step, or focus the drawing and press R for replay and Space for pause. The profile switch changes the example from step 4 onward. Add `?profile=off` to a step URL to select the other branch.

## Evidence

| Check | Result | Scope |
|---|---|---|
| Documentation | Passed | 48 records, backward dependencies, source register, five local skills, C04 contract and reference calculations |
| Existing study | Passed | The separate C04 study exercised allow and deny, quiz, replay, keyboard, themes and reduced motion at five widths. No new C04 route was built. |
| Build and state | Passed | TypeScript, four Node tests, L01 validated against the shared JSON Schema in the browser suite |
| Site | Passed | Chromium at 100% zoom, keyboard and pointer. Six steps × two profile settings × two themes × six sizes. Checked label bounds and page width, both branches, restore, reset with cancellation, offline mode, hidden answers, self-score, search, Escape, storage errors, unknown links and history. |
| Motion | Passed for tested paths | One SVG clock, 850 ms per transfer, starts 900 ms apart. Pausing mid-route held time and position for over one second. Repeated replay did not change saved progress. Reduced motion kept the same settled diagram text and removed travel. |
| Review | Pending | Independent technical and learner reviews, full screen reader and contrast audit, browser zoom at 400%, field performance, slow-device profiling and cross-browser checks |

### Scene sequence

| Key | Observable change | Requests in this run | Names supplied to B |
|---|---|---:|---:|
| predict | Preview the two messages above empty trays | 0 | 0 |
| first | A sends a name and receives an acknowledgement | 1 | 0 |
| second | B sends the question alone | 2 | 0 |
| profile | Replace B with the app’s selected input | 2 | 1 on, 0 off |
| compare | Inspect both replies under the same model | 2 | 1 on, 0 off |
| check | Commit or reveal, then defend a deletion design | 2 | 1 on, 0 off |

### Technical scope

| Claim | Evidence | Limitation and correction test | Verdict |
|---|---|---|---|
| Training adjusts learned numbers. Inference uses them to score possible continuations. | [Google ML Crash Course](https://developers.google.com/machine-learning/crash-course/llm/transformers), [Hugging Face Transformers generation guide](https://huggingface.co/docs/transformers/llm_tutorial), web editions reviewed 18 December 2026 | This is a fixed text generator. A system that trains between requests would break the assumption. Both variants must have zero updates in every step. | Supported within scope |
| A profile can explain a correct answer. | [L01 brief](../../lessons/01-llm/L01.md), [fixture v1](../../fixtures/L01.ts) | Simulated replies only. A guess or repeated message is another explanation. Check the actor adding the name and compare B with the profile off. | Demonstrated by construction |

### Screens and corrections

Compared the live design reference at steps 1 and 5 and its Practice screen with the local study at 1,363 × 936. The new sheet starts at x 243, the rail at x 1,068 and the stage is about 785 × 657. These are within the specified tolerances. The extra vertical space above the diagram keeps the lesson title readable. No time estimate is displayed before a learner trial.

- [Prediction](predict.png), [profile on](profile.png), [profile off at the check](check.png), [dark theme](dark.png), [phone diagram](phone.png) and [phone guide](phone-guide.png).
- Fixed a route label touching the model and a portrait connector crossing the reply. Moved the sequence into its own space, bent the portrait paths and rechecked the adjacent steps.
- Fixed Escape clearing a nonempty search field before dismissing the dialog. Verified focus returns to Search.
- Fixed phone controls covering Transcript. The footer now occupies its own row. The browser test scrolls Transcript into view and checks the hit target at all three mobile widths.

The next dependency is review of L01 before expanding the course. These checks cover one lesson and do not establish accessibility conformance or learning outcomes.
