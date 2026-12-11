# Walkthrough and submission checklist

## Suggested 3–5 minute recording (record in your own voice)

- **0:00–0:35 — Problem:** show the ranked queue. Explain this is a synthetic-only prioritisation prototype, not a live customer system.
- **0:35–1:20 — Demo:** filter high priority, search a course, open reasons. Score a referral with 15-minute response, one follow-up, start in 7 days and fees requested. Contrast with a remote Instagram enquiry with a long delay. Explain suggested actions are a separate policy.
- **1:20–2:15 — Pipeline:** show `generate()` and the training pipeline. Describe Bernoulli outcomes, 2,000 rows, the 70/30 split, train-only preprocessing and no LLM/API keys.
- **2:15–3:00 — Explainability:** show `predict()`. Explain standardised numeric coefficients, one-hot category groups, largest absolute log-odds contributions and why association is not causation.
- **3:00–3:40 — Evidence:** show the evaluation report, 24 cases, and run tests. Mention 71.5% accuracy versus 63.8% majority baseline; acknowledge recall of 47.9% and synthetic limitations.
- **3:40–4:30 — Tradeoffs:** $0 external inference fee is not zero hosting cost. Explain real-data chronological splitting, calibration, fairness, privacy and human review. Acknowledge AI assistance and be prepared to explain the code.

## Before submitting

- [ ] Run setup from a fresh environment; train, test, launch.
- [ ] Read the code and verify you understand it; do not claim authorship without acknowledging assistance where appropriate.
- [ ] Confirm repository visibility and give reviewers access. Do not publish the confidential task PDF or private email contents.
- [ ] Record your actual screen walkthrough (this repository includes a script, **not** a completed video).
- [ ] Share the recording using the access setting requested in the email; avoid showing private mailbox/account information.
- [ ] Provide a live demo if possible, or use the short screen demo. A local Arena preview is temporary, not a permanent deployment.
- [ ] Check links in an incognito/private window; private repository access must be separately granted to reviewers.
- [ ] Submit once via the email's task form with task ID AI-C before **16 December 2026, 11:59 PM IST**. Use the email fallback only if the form fails. Nothing has been submitted automatically.
