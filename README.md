# EnquiryIQ — explainable coaching enquiry scoring

A local, reproducible AI-C prototype: prioritise fictional coaching enquiries, inspect three score drivers, and get a suggested follow-up. Core scoring needs no LLM, external inference service or paid API. Optional Arena-assisted follow-up drafting is available; all demo inputs remain fictional.

## Run locally

Requires Python 3.11 (tested), pip, and a terminal in this folder.

```bash
python -m venv .venv
source .venv/bin/activate
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m scripts.train
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000` for the dashboard; `/docs` for interactive API documentation. Training creates the ignored `artifacts/model.pkl`. The server fails fast with a setup message if it is absent. Do not load pickle files obtained from other people.

```bash
python -m pytest -q
curl -X POST http://localhost:8000/api/score \
  -H 'Content-Type: application/json' \
  -d '{"course":"JEE","source":"Referral","location":"Local","response_time_minutes":15,"follow_ups":1,"days_to_start":7,"fee_details_requested":1}'
```

`POST /api/score` returns a 0–100 score, probability, three distinct reasons with direction and log-odds contribution, priority, suggested next action and synthetic-model warning. Invalid/missing/extra fields return HTTP 422. `GET /api/enquiries` returns 60 fictional examples sorted descending, without outcome labels. `GET /api/metrics` exposes evaluation metrics; `GET /health` checks model loading.

## Features delivered

- Exactly 2,000 reproducible synthetic enquiries, including all requested fields and a joined outcome.
- Fitted scikit-learn logistic regression with preprocessing inside a single pipeline.
- Exact, model-derived top-three feature contributions (not invented LLM explanations).
- Validated FastAPI endpoint, action policy, interactive API docs.
- Responsive ranked queue, priority filters, search, reason drilldown, new-enquiry form.
- 600-row holdout evaluation, 24 individually inspectable evaluation cases, precision/recall/accuracy and cost report.
- Automated tests for data, API, validation, explanation math, actions, and held-out case membership.

## Dataset and model choices

`scripts/train.py` uses NumPy RNG seed 42. Course and location are categorical; response time is clipped log-normal (many quick and a few very slow responses). Follow-ups, intended start and fee interest are generated independently. A documented logistic function encodes **assumptions**, such as referrals being more likely to join and long response delays correlating with lower joining rates. Outcomes are sampled as Bernoulli draws, not deterministic labels. All IDs are fictional; no names, phones or emails are collected.

The features are a **snapshot before the outcome**: time until first response, follow-ups *so far*, intended days until start and whether the prospect has already requested fees. There are no post-enrolment fields. In real data the snapshot definition must be enforced to prevent leakage. Course, source and broad location are one-hot encoded; numeric columns are standardised using training data only. Logistic regression is small, fast and explainable. No LLM is necessary for this structured classification problem. The optional draft writer never changes model scores or reasons.

Data is stratified 70/30 into 1,400 training and 600 holdout rows with seed 42. Five-fold cross-validation runs only on the training partition. Hyperparameters and the 0.5 reporting threshold are fixed, not chosen on the holdout. Retraining regenerates the dataset and report deterministically except for timing.

## Explanation and action assumptions

The score is `100 × P(joined)`, rounded to one decimal, not a calibrated real-world promise. Each transformed feature contributes `coefficient × encoded_value` to log-odds. Categorical columns are regrouped by original field; the largest three absolute field contributions are returned. Numeric contributions are relative to training means. Category contributions depend on the one-hot/intercept parameterisation; they are not SHAP values or causal effects. Only the top three are shown, so they do not by themselves reconstruct the entire logit.

A separate, transparent policy uses **unrounded probability**: at least 0.65 → `call today`; otherwise, if fees have not been requested → `send fee details`; otherwise → `follow up in 3 days`. Medium priority starts at 0.35. These are demo operational cutoffs, distinct from the 0.5 classification threshold in the report. More follow-ups correlating negatively does not mean follow-ups cause failure.

## Evaluation and limitations

See [evaluation report](reports/EVALUATION.md), [metrics](reports/metrics.json), [24 cases](reports/evaluation_cases.json) and [all 600 predictions](reports/holdout_predictions.csv). Synthetic holdout accuracy is **71.5%**, precision **64.2%**, recall **47.9%**. These numbers measure recovery of our own synthetic assumptions, not business effectiveness. External API cost is **$0 per 100 scores**; infrastructure cost is not zero or included in that figure.

Not implemented: production authentication, database persistence, uploading real enquiries, rate limiting, real-world calibration/fairness validation, deployed hosting, or screen recording. The queue is a 60-row demo sample, not all 2,000 records; scoring a new enquiry does not persist it. You can explicitly add it to the in-memory demo queue; refreshing the page resets those additions. Inputs outside training ranges are accepted only within explicit safety limits and may extrapolate unreliably. A production version should reject or flag such distribution shifts.

Keep this evaluation project private until sharing permissions are agreed. No task PDF or mailbox contents are included. The local server has no authentication: do not expose it on a public host as a real admissions service.

## Submission preparation

See [walkthrough script and checklist](docs/WALKTHROUGH.md). Review and understand the implementation, record your own 3–5 minute walkthrough, and arrange reviewer repository access. AI assistance was used in implementation and documentation; the candidate should verify and be able to explain all choices before submission.


## Optional Arena API integration

Arena supports OpenAI-compatible requests at `https://api.arena.ai/v1` ([API documentation](https://platform.arena.ai/docs/api)). This app calls its chat-completions endpoint **server-side only**, using `httpx`.

1. Copy `.env.example` to `.env`.
2. Create a key in your Arena dashboard and set `ARENA_API_KEY` locally. Never paste it into chat or frontend code.
3. Set `ARENA_MODEL` to an exact model ID available in your Arena workspace. The coding router is tuned for coding tools, so select a suitable direct model rather than assuming it suits message drafting.
4. Restart with `uvicorn app.main:app --env-file .env --host 0.0.0.0 --port 8000`.
5. Score an enquiry, then click **Draft a follow-up**. This explicitly calls `POST /api/draft`; simply viewing or scoring enquiries never triggers a paid call.

Only the course and suggested next action are sent to Arena—no ID, location, score, reasons or contact information. The endpoint recomputes the action rather than trusting a browser-supplied action. A 12-second timeout, API failure, missing credentials/model, or malformed output returns a local template. Raw upstream errors and secrets are not exposed. Drafts are rendered as text, never HTML, and **must be reviewed**: generation can still invent details despite prompting. Nothing is sent to a student.

The Arena integration has mocked tests for success, timeout, authentication failure and invalid responses. **Live authenticated Arena calls were not tested**: no key was supplied and this sandbox restricts outbound access to the API host. Core scoring is still usable offline. Restart outside that restriction to verify real credentials and model access.

### Optional generation costs and deployment safety

The evaluation report's $0 external API cost covers **local model scoring only**. Arena drafts are billed to your workspace at the selected model's current rates. No flat dollar figure is assumed. For 100 drafts, estimate `100 × (average input tokens × input USD/million + average output tokens × output USD/million) / 1,000,000`, then verify against actual usage. Output is capped at 160 tokens; token counts and rates must be measured for the chosen model. Do not describe enabled Arena drafting as free.

The prototype has no authentication or rate limiting. **Do not deploy this with a funded Arena key on a public unauthenticated endpoint**; add authentication, per-user limits and spend controls first. Keep it local for this task demo.


## Interactive presentation workspace

- **Enquiry workspace:** visual lead cards, compact list toggle, priority filters, search, three sort orders and reason drilldowns. Click summary cards to explore priorities or the model.
- **Scoring studio:** ready-to-join / exploring / nurturing presets, structured form, score ring, three visual drivers, suggested action, optional Arena draft and copy action. Editing inputs clears stale results.
- **Demo queue:** add a scored example to the current page session. All added examples disappear on refresh; no database or personal records are created.
- **Model insights:** visual data pipeline, real holdout metrics, baseline, action policy and limitations.
- **Guided demo:** an eight-step, action-aware on-screen tour to explain the workflow with minimal narration. It does not replace understanding the implementation or the required walkthrough recording.

Frontend assets are plain HTML/CSS/JavaScript, with no build step, third-party CDN, fonts or analytics requests. Responsive layouts, keyboard-focus styles, native dialogs and reduced-motion support are included. A jsdom interaction smoke check passed against the running API for loading, filters, list view, empty states, drilldown, presets, scoring, add-to-queue, fallback drafts, stale-result clearing, tour and insights. This is DOM-level testing, not a claim of visual browser verification.


## First-time user onboarding

A welcome screen appears on the first successful workspace load and can be dismissed. **Start walkthrough** launches eight contextual steps that highlight actual controls, guide required clicks, wait for the scoring response and finish on model evidence. Back, Exit and Escape are supported; replay with **Guided demo** or **?**. The guide never calls the optional Arena draft endpoint automatically. Browser-local storage remembers welcome dismissal only; no personal data is stored.

- [New-user click-by-click guide](docs/USER_GUIDE.md)
- [Reviewer walkthrough, four-minute recording script and submission checklist](docs/WALKTHROUGH.md)

The interface and handoff documents are prepared for review. Recording the real video, arranging repository access, checking final links and submitting remain manual steps.


### Onboarding regression tests (optional development tools)

The app itself still requires no Node build step. To run the DOM-based walkthrough checks with Node.js 18+:

```bash
npm ci
npm run test:ui
```

Eight tests cover scenario comparison (success, ties, failures and stale responses), first-run welcome, dismissal/replay, all eight guided steps with required actions, optional draft non-invocation, Back and Escape cleanup. DOM tests mock API data and native dialog methods; they do not verify browser layout or replace the Python API/model tests.


### Side-by-side scenario comparison

In **Scoring studio**, scroll to **See the difference, side by side**. Select scenarios A and B, then click **Compare scenarios ↔**. Defaults compare Ready to join with Needs nurturing. Both predictions come from the same `/api/score` endpoint: the screen shows each score, priority, three drivers and next action, plus the score gap and an input-difference table. Identical scenarios reuse one prediction. Changing a selection clears stale results; failed comparisons can be retried. This does not alter the scoring form, add queue records, call Arena or send messages. Multiple input differences are illustrative associations, not a causal experiment.
