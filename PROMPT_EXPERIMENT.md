# Real-provider prompt evidence procedure (Part C Q3)

The assignment requires an actual bad AI response and the prompt change that fixes it. A synthetic test double is useful for regression testing but is not a real provider response. No live provider key has been supplied and no observed bad model output is claimed.

## Steps

1. Choose a supported LLM provider. Use an environment variable for the API key; never commit it.
2. Run the experiment script after compiling the API (Node 22):
   `node 01-Part-A-OptionLens/scripts/prompt-experiment.mjs`
   Set LLM_API_KEY, LLM_MODEL, and optionally LLM_URL beforehand. This makes two requests to the configured provider; fees may apply.
3. The script runs a deliberately underspecified baseline prompt, then the exact application prompt with the same deterministic strategy facts and allowed statements. It writes timestamped response text and the validation result to prompt-evidence.json locally. It never writes the secret.
4. Read the actual baseline response. If it contains no incorrect claim, do not call it bad; try another legitimate edge case and document it. If the final output is rejected, report that honestly and improve the prompt or document fallback behavior.
5. Add a short real response excerpt, what was wrong and what changed to ANSWERS.md Q3 (100–250 words). Keep original records locally and redact anything private.

The current unit test in api/src/explain.spec.ts supplies a deliberately invalid mock provider response and verifies fallback. It does not satisfy the real-provider observation requirement alone.
