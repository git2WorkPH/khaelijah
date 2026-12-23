# JC-Model engineering review

**Decision requested — approve an offline evidence review pilot. Hold production use and active assessment execution.** This is a proposal against local task branch commit `deccb27`. The local master snapshot at `40f0296` lacks the branch's TASK-019 work. No roadmap change has been enacted.

The most useful first product would take existing authorised findings and approved advisory snapshots, show which claims each source supports, flag contradictions, and draft a remediation report for review. Start with synthetic material. Measure minutes saved per correctly reviewed case and the number of incorrect conclusions that reviewers miss. Keep the existing manual process until a blinded comparison supports change.

The foundation is worth keeping. SQLite already preserves document versions, the planner rechecks selected passages, and the training registry separates experiments from live knowledge. The software currently assumes one trusted operator. A source approval cannot authorise work on a system. There is no case isolation, evidence custody workflow or report release control.

Three observations drive the recommendation.

- A direct source check accepted both an empty citation list and an unsupported statement carrying a real passage ID. A valid ID only proves that the passage was supplied.
- The persistent question command returns quotations. The separate learned model produced one incoherent validation answer in 75.7 seconds before the run timed out. Reconstructing the training order shows that only two of twelve categories were represented in its first 27 updates. The experiment cannot establish a model capacity ceiling.
- The existing review process gates sources, datasets and benchmark results. There is no operational finding review process to replace, so the team needs to measure a human baseline before promising savings.

**Proposed investment** is 3–5 engineering weeks through a scoped offline foundation, with a decision after the first week. Full indicative effort and dependencies appear in the roadmap. No hardware purchase, provider, additional database or autonomous agent is needed for this pilot.

## Reading guide

1. [Current state and verification](01-current-state-assessment.md)
2. [Architecture and component decisions](02-architecture-review.md)
3. [Model, agent and human feedback](03-ai-agent-review.md)
4. [Security requirements and source authority](04-cybersecurity-gap-analysis.md)
5. [Claim validation and automation gates](05-automated-validation-strategy.md)
6. [Knowledge and learning](06-continuous-learning-strategy.md)
7. [Prioritised findings and application security](07-application-security-review.md)
8. [Target design and boundaries](08-target-architecture.md)
9. [Phased investment](09-engineering-roadmap.md)
10. [Proposed backlog](10-engineering-backlog.md)
11. [Maturity scores and decisions](11-head-of-engineering-verdict.md)
