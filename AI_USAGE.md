# AI usage

ChatGPT was used to inspect the assignment, design the architecture, generate an initial application, write test cases and draft the review and answers. The candidate should review every function and revise the documents into their own words before submission.

## Actual useful prompts from this conversation

1. "now fork it and anlaysis these repo and also the pdf" — extracted the seven-page brief and mapped requirements.
2. "now kinldy make it folder ig there are 3 task right ..?" — organized the repository into three assessment sections.
3. "kinldy build the proper and make sure all the task is done" — requested implementation of all three parts.

## AI errors and correction

In its earlier analysis, ChatGPT showed the short-position sign error using an assumed correct average entry price. That isolated one defect but did not show what the original function actually returns: opening a short at 100 from zero sets the average to 50, so buying it back at 50 returns zero realised P&L before fees, rather than the illustrated negative 3,750. The Part B review now explicitly separates these two faults and the test checks the actual combined behavior.

The initial implementation also treats premiums below undiscounted intrinsic value as invalid to comply with the assignment, even though the European put lower bound under positive interest rates can be lower. This distinction is documented.

## Verification and honesty

AI generated the code; it does not establish that a build or tests passed. No real LLM output was observed because no API key was available in this session. The Part C bad-output example is explicitly synthetic. Do not represent it as a real provider run. The candidate should execute the project, record real observations, add any follow-up prompts actually used, and explain the engine independently.

## Follow-up verification

Actual prompt: "now make it fully like deeply analaysis then build the entire system". The initial CI run demonstrated a real AI-generated defect: Mongoose infers LTP as number | null, but the strategy service only excluded undefined, so TypeScript refused to compile. The fix validates that the stored LTP is a finite number before constructing a Leg. This was detected from the GitHub Actions compiler log, not inferred. Initial CI also reported dependency audit vulnerabilities; these must be reviewed against production dependencies before deployment. Added integration smoke tests, more engine checks and one optional scenario feature. No external LLM response was observed.

## Final alignment pass

Actual prompt: "make all of 100 make sure it is perfectly align with the assignment pdf". Added independent SciPy reference calculations, browser test coverage, dependency audit and deployment runbook. The AI previously described Docker smoke as pending after it passed; the actual completed workflow (46834716275) was checked and documentation corrected. A real LLM provider response, hosting and candidate recording remain outstanding; no evidence is fabricated.
