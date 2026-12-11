# EnquiryIQ · First-time user guide

**Purpose:** help an admissions team prioritise fictional coaching enquiries and decide the next follow-up. No real students or contact details are used.

## Start here

1. Open the app. On your first visit, a welcome screen appears.
2. Select **Start walkthrough →** for guided, highlighted instructions on the actual interface.
3. Prefer to explore? Select **Explore on my own**. Replay the guide anytime with **Guided demo**, the sidebar tour link or **?** in the header.

The guide takes about two minutes, waits for the required clicks, and does not trigger paid generation automatically. Use **Back** to revisit a step, **×** or **Escape** to exit. The welcome screen remembers dismissal in this browser when local storage is available.

## Click-by-click product flow

| Step | Where to click | What happens / what to look for |
|---|---|---|
| 1 | **Enquiry workspace** in the sidebar | See summary cards and a queue of 60 fictional enquiries, initially sorted by score. |
| 2 | **High** above the queue | See call-ready leads. Select **All enquiries** to restore the full queue. |
| 3 | **View reasons & next step ↗** on a card | Open its score, top three model drivers and recommended action. Close with **×** or Escape. |
| 4 | **Score an enquiry** or **Scoring studio** | Open the fictional-enquiry form. |
| 5 | **Ready to join** scenario card | Populate all fields with a referral example. No typing is necessary. |
| 6 | **Generate score →** | Call the local model and show a score ring, three drivers and next action. Wait for the result before proceeding. |
| 7 | **Add to demo queue ＋** (optional) | Add the scored example to the current page session. Go back to **Enquiry workspace** to see it. Refresh removes additions. |
| 8 | **Draft a follow-up** (optional) | Create reviewable text. Without Arena setup, a local template is shown; configured Arena calls may cost money. Nothing is sent. |
| 9 | **Copy draft ↗** | Copy the text if your browser allows clipboard access; otherwise manually select and copy it. Review before using it. |
| 10 | **Model insights** | Inspect accuracy, precision, recall, baseline, dataset split, policy and limitations. |

## What the form means

- **Interested course:** JEE, NEET, Foundation or IELTS.
- **How did they find you?:** enquiry channel, not a marketing recommendation.
- **Location:** broad local / nearby / remote category; no address is collected.
- **First response time:** minutes until the institute's first response.
- **Follow-ups so far:** count only those already made before this scoring snapshot.
- **Intended start:** how many days away the prospect plans to start.
- **Requested fee details?:** whether the enquiry already included a fee request.

Try **Needs nurturing** after the first example and score again to compare. Changing fields clears the old result so you cannot mistake it for an updated score.

## Read the result in three parts

1. **Score:** estimated joining likelihood from a synthetic-data model, not a real-world guarantee.
2. **Drivers:** the three strongest model contributions. Green raises the score; amber lowers it. These are correlations within the fitted model, not causal claims.
3. **Next step:** a transparent policy: high-scoring enquiries → call today; otherwise share fees if not requested, or follow up in three days.

Never use a score to deny a student access or judge their ability. Human judgment stays in control.

## Helpful controls

- Search by enquiry ID, course, source or broad location.
- Use **Cards / List** to change layout.
- Sort by **Highest score**, **Fastest response** or **Starting soon**.
- Select **Reset filters ↺** if you cannot find an example.
- The queue starts with a 60-row sample; the training dataset contains 2,000 records.

## If something does not work

| Symptom | Next step |
|---|---|
| Loading fails | Check the server is running, then select **Retry loading**. |
| Model missing at startup | Run `python -m scripts.train`, then start the server again. |
| Invalid form | Correct the highlighted field; keep whole-number inputs within their displayed limits. |
| Walkthrough Next is disabled | Complete the click shown in its task box. At the scoring step, wait for a successful response; retry Generate score on failure. |
| Walkthrough target is missing | Use Back to revisit the previous step or exit and restart Guided demo. |
| Draft says local template | Normal when Arena is not configured or unavailable. Core scoring still works. |
| Added lead disappears | Expected: demo additions reset on refresh. |

For local setup see [README](../README.md). For a recording-ready presentation see [WALKTHROUGH](WALKTHROUGH.md).


## Compare two examples (ideal for the video)

1. Open **Scoring studio** and scroll to **See the difference, side by side** below the main form.
2. Leave **Scenario A: Ready to join** and **Scenario B: Needs nurturing**, or select different examples.
3. Click **Compare scenarios ↔**. The local API scores both examples.
4. Read the score gap, three drivers and next action on each card. The input table highlights differing fields.
5. Change a dropdown and compare again to refresh. Choosing the same scenario on both sides shows a tie.

No paid AI request is made. Existing form values and the queue are unchanged. Differences reflect multiple synthetic inputs; do not describe them as proven causal effects.
