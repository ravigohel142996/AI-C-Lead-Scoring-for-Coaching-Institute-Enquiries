# Evaluation report

## Protocol

Exactly 2,000 synthetic records generated with seed 42, stratified into 1,400 training / 600 held-out examples. Standardisation and one-hot encoding fit only on training data. Logistic regression uses fixed defaults with `max_iter=1000`; 5-fold training-only ROC-AUC is 0.7670. No holdout-driven tuning. Classification threshold is 0.5. Reproduce with `python -m scripts.train`.

| Holdout metric | Value |
|---|---:|
| Accuracy | 71.50% |
| Precision (joined) | 64.20% |
| Recall (joined) | 47.93% |
| F1 | 0.5488 |
| ROC-AUC | 0.7520 |
| Brier score (lower is better) | 0.1911 |
| Majority-class accuracy baseline | 63.83% |
| True negative / false positive | 325 / 58 |
| False negative / true positive | 113 / 104 |

The model improves accuracy over the majority baseline but misses 113 of 217 joiners at the reporting threshold. Lowering the threshold may improve recall at the cost of staff time and precision; make that choice on a separate validation set and an explicit calling-capacity objective. Priority/action cutoffs are demo policies, not empirically optimised thresholds.

## Test cases

`evaluation_cases.json` contains 24 fixed rows from the held-out partition with all inputs, expected joined outcomes, predicted probabilities and binary predictions. `holdout_predictions.csv` contains all 600. Neither file is used to train the model. These are noisy sampled outcomes, not claims that a particular input must always join.

The separate automated suite checks reproducibility, row count, sorted queue, no outcome exposure in queue results, valid score ranges, three distinct drivers, explanation math, all action branches, missing fields, unknown categories, negative/oversized numbers, fractional counts, extra outcome fields and held-out case membership. Run `python -m pytest -q` (22 tests passed in this environment, including optional Arena integration mocks).

## Cost and latency

No external inference calls: **$0 external API charges per 100 requests**. A local benchmark during training measured approximately **2.85 ms per single-row model prediction**, averaged over 100 sequential predictions; this includes dataframe/preprocessing but excludes HTTP, explanation formatting, startup and network time. This is a small local measurement, not a production SLA. See `metrics.json` for the current machine measurement.

For an illustrative—not measured—$0.05/hour CPU instance, if the full request took 10 ms CPU time, 100 scores would use about one CPU second: `$0.05 / 3600 ≈ $0.000014` of CPU time. Idle server cost, memory, storage, bandwidth and platform billing minimums dominate small deployments and are not included. The project does not need an LLM token budget.

## What changes with real data

1. Collect consented, de-identified historical snapshots; define joining and an outcome window (for example 30 days). Exclude incomplete outcomes/right-censoring. Never train on later follow-ups or post-joining events.
2. Split chronologically and group by person/institute to prevent repeat-enquiry leakage; compare to staff heuristics and simple baselines. Use cross-validation and separate validation for model/threshold selection.
3. Check imbalance, missingness, duplicate leads, source drift and delayed labels. Fit imputation and all preprocessing only on training data.
4. Evaluate PR-AUC, calibration curves, precision@daily-call-capacity, recall, subgroup errors and bootstrap intervals. Validate or remove location/source if they introduce unfair proxy effects.
5. Calibrate probabilities on validation data if needed. Assess performance prospectively; use human review and never deny opportunities based solely on a score. Track feedback loops: low-ranked leads must not be starved of contact and then treated as naturally low conversion.
6. Add access control, audit logging, retention/deletion policy, monitoring and model versioning; benchmark HTTP latency and actual hosting costs. Compare more complex models only if measured gains justify complexity.

## Interpretation boundary

The generator and learner both have logistic structure; that deliberately makes this an understandable prototype but also makes its evaluation optimistic relative to messy real data. Random synthetic holdout performance does not establish generalisation to any coaching institute. Explanations are exact model associations, not causal recommendations or reasons about a student's merit. No real conversion or fairness claims are made.

## Optional Arena drafts

The reported classification metrics and $0 external inference charges concern local scoring, not the optional `/api/draft` endpoint. Arena drafts incur the selected model’s token charges; see README for the estimate formula. No live Arena evaluation or measured Arena cost is claimed. Mocked API tests verify fallback behavior, not language quality. Generated drafts require human review and cannot alter scores or send messages.
