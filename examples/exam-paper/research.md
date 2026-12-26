# Research: Your LLM demo works. Production is a different exam.

Checked 2026-12-26, from the source pages themselves.

| # | Claim | Status | Source |
|---|---|---|---|
| 1 | The same input can give different output, so ordinary software tests are not enough for LLM systems. | verified | [OpenAI, Evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices) |
| 2 | Run evals on every change. | verified, recommended practice | Same page, "Continuously evaluate" |
| 3 | User input can change a model's behaviour in unintended ways (prompt injection). | verified | [OWASP LLM01](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) |
| 4 | Filtering both input and output reduces that risk. OWASP says it is unclear whether any foolproof prevention exists, so never say guardrails "stop" it. | verified | Same page, prevention section |
| 5 | Uncontrolled use of a pay-per-use model can run up heavy costs. | verified | [OWASP LLM10](https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/) |

Not used: failure-rate statistics such as "X% of AI projects fail". No original source was checked.

From the author's own profile, not from the web: 1.5 years building LLM and RAG systems for medical AI, and about 40% lower token cost.
