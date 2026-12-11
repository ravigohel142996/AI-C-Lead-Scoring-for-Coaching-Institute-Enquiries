# EnquiryIQ · Reviewer walkthrough & recording plan

## Reviewer quick start

1. Follow the [README setup](../README.md#run-locally), train the model, and launch the app.
2. On the welcome screen select **Start walkthrough →**. The eight-step guide highlights real controls and waits for key actions.
3. Complete the queue → reasons → scenario → score → insights flow. No API key or paid request is required.
4. Read the [evaluation report](../reports/EVALUATION.md) for methodology, test cases, cost and limitations.

New users can follow the full [click-by-click user guide](USER_GUIDE.md). The walkthrough does not send messages, submit the task, or record a video.

## Recording preparation

- Use fictional inputs only. Close your mailbox and hide terminals containing secrets.
- Run `python -m scripts.train` and `python -m pytest -q` beforehand.
- Open the app in one tab and `reports/EVALUATION.md` in another.
- Reset to the enquiry workspace; select **Guided demo** to replay onboarding.
- Record a real 3–5 minute screen walkthrough in your own voice. The script below is a guide, not a completed recording.

## Four-minute script: clicks and concise narration

| Time | On-screen action | Suggested narration |
|---|---|---|
| 0:00–0:25 | Show welcome; start the guided walkthrough. | “EnquiryIQ helps an admissions team decide which fictional enquiries to contact first. The built-in guide makes the workflow usable without a separate explanation.” |
| 0:25–0:50 | Show summary; click High; Next; open a card’s View reasons. | “The queue is ranked by estimated joining likelihood. Here I can inspect the three strongest model signals and the suggested next action.” |
| 0:50–1:25 | Continue to Scoring studio; click Ready to join; Generate score. | “I’ll load a fictional referral example. The trained local model returns a score out of 100, three explanations and a follow-up action. No external AI request is needed for scoring.” |
| 1:25–1:50 | Scroll to the comparison section; click Compare scenarios with its default selections. | “Here are two fictional examples, scored by the same local model. The cards show their scores, reasons and next actions; the table highlights which inputs differ. These differences are illustrative, not causal claims.” |
| 1:50–2:10 | Show the optional draft control; continue without clicking if avoiding charges. | “Follow-up drafting is optional. It uses a local template without credentials, or Arena if configured. Generated text needs human review and is never sent automatically.” |
| 2:10–2:45 | Continue to Model insights. | “The dataset has 2,000 synthetic enquiries: 1,400 training and 600 held out. Accuracy is 71.5%, precision 64.2%, and recall 47.9%, compared with a 63.8% majority baseline. The limited recall is a clear tradeoff.” |
| 2:45–3:15 | Show `scripts/train.py` and `app/model.py`. | “Seeded generation produces noisy joined outcomes. The pipeline fits one-hot encoding, numeric standardisation and logistic regression on training data only. Explanations group contributions by original field.” |
| 3:15–3:40 | Show evaluation report, 24 cases and test result. | “The report includes 24 inspectable held-out cases and all 600 predictions. Local scoring has no external API fee, although hosting still costs money. Arena draft costs depend on token rates.” |
| 3:40–4:10 | Return to limitations and finish tour. | “This measures synthetic assumptions, not proven real-world performance. Real use needs consented data, chronological validation, calibration, fairness checks and access controls. AI assistance was used, and I have reviewed the implementation.” |

Only say you have reviewed the implementation after actually doing so. Be prepared to explain the code and tradeoffs in the interview.

## Submission readiness

### Included
- [x] Synthetic dataset, reproducible training and scoring API.
- [x] Interactive workspace, scenario form and model explanations.
- [x] First-visit welcome, action-aware walkthrough and replay controls.
- [x] Evaluation report, at least 20 cases, accuracy, precision, recall and scoring-cost discussion.
- [x] Setup instructions, assumptions, known limitations and example environment configuration.
- [x] User guide and recording script.

### Still requires your action
- [ ] Run setup, training and tests in your submission environment.
- [ ] Review and understand the code; acknowledge assistance where appropriate.
- [ ] Confirm reviewers have access to the private repository. Do not publish the confidential task PDF or private email.
- [ ] Record the required 3–5 minute screen walkthrough; upload it and configure the requested sharing permissions.
- [ ] Provide a stable live demo if desired, or use the recording. The Arena preview is temporary, not a permanent deployment.
- [ ] Verify all links in a private/incognito window; private repository reviewer access must be granted separately.
- [ ] Submit task ID **AI-C** through the email’s form before **16 December 2026, 11:59 PM IST**. Use the email fallback only if the form fails.

**No video, deployment, reviewer access grant or task submission is automatically completed by this walkthrough.**
