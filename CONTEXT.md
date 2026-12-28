# Counterpoint glossary

The words we use in the product, the code and the PRD. Use them exactly; avoid the synonyms listed.

| Term | Meaning | Avoid |
| --- | --- | --- |
| **Opinion** | What the user types or picks: something they believe (`debate.originalOpinion`). | claim, prompt |
| **Thesis** | The opinion as it will be debated, after the Thesis Analyzer (`debate.clarifiedThesis`). Often identical to the opinion. | topic, statement |
| **Thesis Analyzer** | The step that checks an opinion is clear enough to debate and, if not, offers sharper rewordings. | validator |
| **Topic suggestion** | A ready-made opinion the app offers on the opinion screen. | prompt |
| **Persona** | The opponent's personality: The Skeptic, The Devil's Advocate, The Fact Checker (`PersonaId`). | bot, character |
| **Difficulty** | Beginner, Intermediate or Expert. Changes how demanding the opponent is, never how the user is scored. | level (in code) |
| **Debate** | One open-ended conversation about one thesis, between the user and one persona at one difficulty. | chat, session |
| **Message** | One turn by either side. `sender` is `user` or `opponent`. Numbered by `sequenceNumber` from 1; the report calls it "Message N". | |
| **Argument** | A user message. The user always argues first. | |
| **Rebuttal** | An opponent message, answering the user's last argument. | response |
| **Ending a debate** | Only the user ends a debate (or it ends at the **safety cap** of 20 arguments). Then it goes to review. | finishing |
| **Transcript** | All messages of a debate, in order. | history |
| **Evaluation** | The independent evaluator's structured judgement of the user's argumentation (`debate_evaluation`). One per debate. | grading |
| **Dimension** | One of five scored aspects: Logical Consistency, Evidence Quality, Counterargument Handling, Clarity & Structure, Intellectual Honesty. Each 1–5. | category |
| **Argumentation Score** | The overall score, computed by the server from the dimensions. Never produced by the model. | grade |
| **Debate Outcome** | Who made the stronger case in this debate. Separate from the score, and not a verdict on whether the thesis is true. | winner |
| **Report** | The page that presents the evaluation. | results |
| **Guest** | A visitor without an account. Technically an anonymous user (`user.isAnonymous = true`) with a session cookie. | anonymous session |
| **Viewer** | Whoever is making the request: a guest or a signed-in user. | |
| **Mock engine** | A placeholder AI implementation used until real models are chosen. | fake, stub |

## Debate status

`active` (arguing) → `completed` (user ended it) → `evaluating` → `evaluated`, or `failed` (evaluation errored; retried on the next report visit).
