# JC Model

JC Model is a local TypeScript project with two goals. **Today you can review fictional software findings and trace each decision back to evidence.** The longer-term goal is an AI coworker that can research a question, explain its sources, and write and test code with you.

The recent work focused on the **offline security review pilot**. It uses rules and human review. The earlier **AI experiments** let you search documents, ask for citations and train a small Transformer. They run separately. The model does not make the pilot's decisions or edit your repository.

## Start here

| What you want to do | Where to start | What you get |
| --- | --- | --- |
| Try a prompt with no setup beyond installed dependencies | [Quick start](#quick-start) | A JSON plan with quotations from local examples |
| Understand the last six phases | [Follow one finding](#follow-one-finding) | A draft with evidence, uncertainty and a review queue |
| Ask about an approved web page | [Internet knowledge](#persistent-internet-knowledge) | Search results and a response with quotations |
| Understand what the model learned | [Training](#how-the-trainable-model-works) | A small decoder, saved weights and experimental text generation |
| Check the build or rehearse recovery | [Verification](#verification) and [operations](Documentation/Acceptance/PHASE-5.md) | Local test results and a restore drill |
| See what is unfinished | [Next milestones](#next-milestones) | Release blockers and the future coworker roadmap |

## Review a project in VS Code

From this checkout, build the extension and open a separate Extension Development Host. Replace the last argument with a cleared local project.

```sh
pnpm build
code --new-window --extensionDevelopmentPath="$PWD" ./cleared-demo
```

Use a single trusted local folder. Open the Command Palette (Shift+Command+P on macOS) and search for **JC Model**.

- **Plan Development Request** accepts a request such as `Review valid`. Choose a plan without memory, opt in to approved decisions, or include an approved passage from the selected project's `data/knowledge.sqlite`. For the last option supply the same source ID, search and pin used for preview. See the JC Model Review output channel for steps, file citations and clarifying questions.
- **Review Fixture Patch** requires an active, saved fixture matching one of the recipes below. Choose trim or queue. Inspect the native diff and proposed checks. Cancel, or confirm to display a manual CLI approval value. The extension never applies changes.
- **Cancel Review** clears the output and invalidates pending results. Close any open diff tabs separately. Cancellation does not interrupt an already running synchronous index scan.

This is a development extension. It reads saved files. Keep sensitive material out of inputs, repositories and output. No model service is required. The separate experiment uses `pnpm research:context PARENT VARIED` and accepts the saved context directory as a third argument for replay. See [Phase 8 results](Documentation/Tasks/Approved/PLATFORM-008.md).

## Remember project decisions

Memory is off by default. Use a stable, cleared checkout with its own owner-controlled `.git` directory. Replace `./cleared-demo` and `build` with the selected checkout and symbol. List the available decisions first.

```sh
pnpm memory options
pnpm memory save ./cleared-demo architecture ports-adapters 30
pnpm memory save ./cleared-demo typing strict 14
pnpm memory list ./cleared-demo
pnpm repo:plan --memory ./cleared-demo "Review build"
pnpm memory forget ./cleared-demo typing
pnpm memory clear ./cleared-demo
```

The last number on save is the lifetime in days (1–90). Saving a category replaces its previous choice. Architecture, typing, testing, workflow and focus are fixed menus. The planner includes active preferences as guidance only when invoked with `--memory`. No decision authorizes an edit or overrides a source review.

The local file `.git/jc-decisions-v1.json` stores only option keys, values and expiry times. No chat history, names, prompts, repository paths, code or finding reports are stored there. Do not supply private text as CLI arguments. Shell history can retain arguments. Reads ignore expired entries, and the next write removes them. Clear removes the file, not backups. Linked worktrees and submodules using a Git pointer file are unsupported. A stale lock after interruption blocks writes until inspected.

For the separate vocabulary study run `pnpm research:semantic PARENT VARIED` with matching local Apple and varied checkpoints. Append the printed run directory to replay. See [Phase 7 results](Documentation/Tasks/Approved/PLATFORM-007.md).

## Summarize synthetic assessment evidence

After importing a canonical synthetic case using the [pilot walkthrough](#follow-one-finding), run:

```sh
pnpm build
pnpm cases summary A 1
```

Substitute the current case and revision. Summary uses the existing draft grant, pinned catalog and audit trail. It shows the current observations, source pointers, build differences and next review steps. A subsequent revision can show a regression, a newly matching build or an inconclusive result. Missing findings remain unverified. The command cannot close cases, test a live application or verify real remediation.

For the separate English study run `pnpm research:polarity PARENT VARIED` with an Apple run directory and matching varied checkpoint. Append the saved polarity directory to replay. See [Phase 6 results and limitations](Documentation/Tasks/Approved/PLATFORM-006.md).

## Preview and apply a controlled fix

Use a disposable, stable directory containing a single cleared fixture. The `trim` recipe accepts a file named, for example, `notes.ts` with exactly this line and an optional final LF.

```ts
export function valid(text: string): boolean { return text.length > 0; }
```

```sh
pnpm repo:patch preview ./cleared-demo notes.ts trim
# Review the diff and tests. Substitute the approval value only if you accept both.
pnpm repo:patch apply ./cleared-demo notes.ts trim APPROVAL
pnpm repo:patch preview-restore ./cleared-demo notes.ts trim
pnpm repo:patch restore ./cleared-demo notes.ts trim RESTORE_APPROVAL
```

The second recipe, `queue`, accepts only `export function fits(count: number): boolean { return count <= 32; }` and changes the comparison to strict less-than. Other modules and arbitrary model output are rejected. The approval value binds the file state, proposed change and tests. It is a confirmation mechanism, not user authentication.

The CLI tests the candidate and checks the installed version in separate child processes with empty environments and temporary working directories. Only fixed fixture code and assertions run. This is process isolation, not an OS security sandbox. Automatic retries are disabled. A failed post-check triggers restoration if the target still matches. Avoid concurrent edits and inspect the file after an interruption. Replacement changes the inode and may lose file metadata.

Run `pnpm research:hops PARENT VARIED` with the Apple and varied checkpoint directories. Append the saved run directory to replay. See [Phase 5 experiments](Documentation/Tasks/Approved/PLATFORM-005.md).

## Plan a development request

Use a cleared, stable TypeScript or JavaScript repository. The local planner recognizes English review, refactoring and testing requests. Replace the sample path and symbol with ones from `pnpm repo:index`.

```sh
pnpm repo:plan ./cleared-demo "Review AuthService"
pnpm repo:plan ./cleared-demo "Propose a refactoring plan for AuthService in src/auth.ts"
pnpm repo:plan ./cleared-demo "Plan tests for splitList" batch-guide batches PIN
```

The last example requires an approved source, search term and current pin from `pnpm coworker preview batch-guide batches`. Use the same database and ranking settings. An outdated pin requires a fresh review. Only use cleared synthetic or public inputs. Shell history and terminal output may retain arguments and results.

A plan links steps to a declaration, imports, importing files and optional source quotation. If the output says `clarify`, rerun with one intent, relative file and symbol. This is a rule-based planner. It cannot establish runtime behavior, edit files, execute target code or send repository contents to a model.

For the separate research track use `pnpm research:pointer PARENT VARIED relative` or replace `relative` with `cross`. Append the saved pointer directory to replay. See [Phase 4 results](Documentation/Tasks/Approved/PLATFORM-004.md).

## Index a selected repository

Run `pnpm repo:index ./cleared-demo` to list files, top-level declarations, line numbers and local import or re-export targets. Add a symbol for exact lookup, for example `pnpm repo:index ./cleared-demo build`. Use an explicitly selected, stable, cleared synthetic repository. Output includes relative paths and identifiers. The index is rebuilt in memory each time, so deletions take effect on the next call.

The scanner parses TypeScript and JavaScript without executing source or loading project configuration. It skips hidden files, links, common build directories and suspected sensitive files. Filters can miss sensitive material or exclude legitimate code. Limits are 256 KiB per file, 8 MiB total input, 10,000 directory entries and 16 directory levels. Resolution covers simple relative imports. Aliases, package resolution, Go source and dynamic imports are outside this phase.

## Study word copying

With the Apple parent and a matching varied checkpoint, run `pnpm research:pointer PARENT VARIED aligned`. Append the printed pointer directory to replay saved weights. This optional extractive experiment selects up to three consecutive words from a short prompt. It leaves decoder weights and coworker behavior unchanged. See [Phase 3](Documentation/Tasks/Approved/PLATFORM-003.md).

## TypeScript and Go

The [platform roadmap](Documentation/Project/ROADMAP.md) starts with an optional offline worker. With Go 1.22 or newer and the existing pnpm dependencies, run `pnpm bridge:verify`. This builds the worker, runs its tests and calls it from compiled TypeScript on synthetic passages. Expect indices 1, 0, 2 with scores 2, 1, 1. SQLite is the default. Set `JC_RANKER=go` to rerank reviewed passages.

The worker counts distinct matching lowercase ASCII terms, breaks ties by input order and drops zero matches. The caller sends only a query and cleared passages over stdin. The process returns indices and scores over stdout. There is no network listener or database access. The worker is a trusted local binary, not a sandbox. Rebuild with `pnpm bridge:build` after cleaning dist.

For the parallel experiment use `pnpm research:copy PARENT` then `pnpm research:replay PARENT TRIAL copy` with the Apple and reading directories. The new nouns score covers 24 questions about four objects held out from fine-tuning.

Security support is limited to reviewing supplied evidence and planning remediation. JC Model cannot run a penetration test against an application or certify its security.

### Reviewed refresh and ranking

Use public, cleared technology sources only. Run `pnpm ranking:verify` to build Go and compare both retrieval paths on synthetic data. With an approved source already registered, use the following commands, substituting its ID and the reviewed content hash.

```sh
pnpm sources due
pnpm sources preview-due SOURCE_ID
# Inspect the preview and confirm rights before activating a version.
pnpm sources commit SOURCE_ID HASH
JC_RANKER=go pnpm knowledge:ask "local storage"
JC_RANKER=go pnpm coworker preview SOURCE_ID "local storage"
```

Use the same ranker for the draft command. Set JC_KNOWLEDGE_PROFILE for a nondefault search profile. Due checks use each source interval and last successful refresh, including unchanged content. Failed attempts leave the previous version active. Refresh is operator-triggered. There is no background crawler or automatic training.

Go reranks up to ten SQLite candidates by distinct matched terms. SQLite resolves ties. Only active, registered and approved chunks with matching source URL and at most 4096 bytes qualify. Keep queries within 256 bytes. A missing worker stops the Go request. Review a fresh pin after changes.

For the copying study run `pnpm research:labels PARENT` and `pnpm research:replay PARENT TRIAL labels`. See [Phase 2 results](Documentation/Tasks/Approved/PLATFORM-002.md).

## Two local AI tracks

**Try the coworker** with the installed Ollama runtime and pinned Qwen2.5 7B model. Start a dedicated server in one terminal.

```sh
OLLAMA_HOST=127.0.0.1:11593 OLLAMA_NO_CLOUD=1 OLLAMA_NOHISTORY=1 OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_LOADED_MODELS=1 ollama serve
```

In another terminal run `pnpm coworker notes` or `pnpm coworker queue`. Stop the server with Ctrl+C when finished. A missing or different model fails closed. There is no automatic download.

Each exercise searches an in-memory SQLite store containing two original examples. The model sees one reviewed passage and drafts advice and a TypeScript function. Check the quotation and review the code yourself. The syntax check cannot establish correctness or safety. No draft is executed or saved. The notes and queue exercises cannot read your persistent database, accept arbitrary prompts or edit a project.

**Train the custom model** using the [Apple setup](Documentation/Acceptance/APPLE-001.md) and a completed Apple run. Replace PARENT and TRIAL with the corresponding local run directories printed by training.

```sh
pnpm research:reading PARENT
pnpm research:replay PARENT TRIAL
```

This tests short answers about colors and objects. It uses the parent vocabulary, trains a separate checkpoint and stops early on a plateau within the two-hour training budget. Replay checks the saved validation loss and reports exact matches for each of three question forms. See the [experiment and results](Documentation/Tasks/Approved/DUAL-001.md).

### Draft from a reviewed source

Use a registered, approved technology source with active chunks in `data/knowledge.sqlite` or set `JC_KNOWLEDGE_DB`. The coworker opens the database read-only. Use public, nonpersonal technical material only. The following example assumes a source named `batch-guide` containing a batch size rule. Substitute your approved source ID and one to six lowercase search words.

```sh
pnpm coworker preview batch-guide batches
# Read the passage locally. Only proceed if relevant and cleared for local inference.
pnpm coworker draft batch-guide batches batch number PIN
```

Replace PIN with the preview fingerprint. Preview does not contact the model. A pin identifies the top matching passage and review record. It does not certify safety or prove a human read it. Repeat preview after changes. The draft step requires the offline server above and includes the quotation alongside a suggested function. Search words and registry metadata stay out of the model prompt.

Choose one operation (`validate`, `normalize`, `deduplicate`, `filter`, `sort`, `batch`, `summarize`) and element type (`string`, `number`, `boolean`). Review the result manually. A passage can contain misleading instructions, and the syntax check cannot verify behavior or relevance. No web material enters training.

### Compare reading transfer

Run `pnpm research:transfer PARENT` with the same Apple parent as before. Use `pnpm research:replay PARENT TRIAL transfer` for the new run and omit `transfer` for the original trial. For the second experiment use `pnpm research:varied PARENT` and `pnpm research:replay PARENT TRIAL varied`. The three hit counts each cover 12 questions. The fresh score covers 12 rephrased color questions using the same held-out objects. See [DUAL-002](Documentation/Tasks/Approved/DUAL-002.md).

**Use synthetic examples only.** This is a command-line prototype. There is no chat server, live security scanner or production release. Keep real reports, credentials, personal information and medical records out of prompts, files and examples. Commands and output can appear in shell history or logs.

## Quick start

Run from the repository root on your laptop. Use Node.js 26.1.0 and pnpm 12.21.0. Node 22.16.0 is the tested minimum. Check with `node -v` and `pnpm -v`. For a fresh checkout, install the locked dependencies once with `pnpm install --frozen-lockfile`. Installation may need network access. The examples below run locally without a paid service, model download or API key.

### 1. Ask a question offline

```sh
pnpm demo "Plan request input validation for a TypeScript API"
```

Look at `plan.citations`. One passage says to validate input at the HTTP boundary and return consistent errors. You may also see a less relevant passage about observability because the search matches words. The `grounded` status means the citations passed structural checks. Read the quotations before trusting the recommendation.

### 2. See what happens when evidence is missing

```sh
pnpm demo "Recommend an authentication approach for an undocumented protocol"
pnpm evaluate
```

The first request should return `insufficient_evidence`. The second command runs five planning examples. These commands build the code automatically. If you only want to explore the AI prototype, continue with [how the demo works](#how-the-current-demo-works).

## Follow one finding

Imagine a fictional application whose interface reports build **Red**. A local advisory says the required build is **Green**. The pilot helps a reviewer answer three questions. What did the application report? What does the advisory require? Is there enough evidence to compare them?

1. **Prepare a disposable workspace.** Follow [Phase 2, Try one case](Documentation/Acceptance/PHASE-2.md#try-one-case). Its copyable example builds the CLI, initializes storage, publishes the synthetic catalog and creates a ten-minute grant plus a small SARIF file. SARIF is a format for tool findings. Only the exact fictional subset in that guide is accepted. No scanner runs.
2. **Import and inspect.** The example ends with `pnpm cases import A 1` and `pnpm cases draft A 1`. Here `A` is the case and `1` is its revision. Import records the evidence. Draft compares it with the advisory. Use `pnpm cases read A 1` to inspect the original.
3. **Read the result.** In `report.observations[0]`, compare `facts.properties.build` with `advisory.requiredBuild`. The expected assessment is `build differs, review required`. The scanner's warning and the advisory's moderate severity come from different sources. Neither proves that a vulnerability exists.
4. **Check the reasoning.** Follow `spans` to the input result and `advisory.span` to the catalog entry. Read `claims` for the local fact, public fact, comparison and recommendation. Missing versions, conflicting evidence or a possible backport can leave the comparison unresolved. Check `report.reviewQueue` for items requiring attention. An empty queue does not close the case.
5. **Decide and retest.** Only after review, use `pnpm cases approve A 1 DIGEST`, replacing `DIGEST` with the value from your draft. Approval records an acknowledgement of that exact draft. The case stays open. For a correction, provision a higher revision and import again. A matching observation links back through `retestOf`.

**Stop there for the first run.** The numbered phases describe how the project was built. You do not need to run them in sequence. For another exercise, use its own fresh disposable workspace. The grant is bound to the imported revision, so editing it in place can invalidate access.

### What each phase added

| Phase | Function | When to use it |
| --- | --- | --- |
| [0 · Manual baseline](Documentation/Acceptance/PHASE-0.md) | Seven fictional decisions | Run `pnpm baseline:review` after building to try the original exercise |
| [1 · Access and storage](Documentation/Acceptance/PHASE-1.md) | Case permissions, private evidence and tamper checks | Learn how a grant works or export the original evidence |
| [2 · Finding review](Documentation/Acceptance/PHASE-2.md) | Import, advisory comparison and retest history | Run the Red and Green example above |
| [3 · Claim checks](Documentation/Acceptance/PHASE-3.md) | Evidence checks, reviewer queue and comparison with human judgments | Run `pnpm shadow blind` before seeing the proposed decisions |
| [4 · Release controls](Documentation/Acceptance/PHASE-4.md) | Switch manual review policies, roll back and trace withdrawals | Rehearse a policy change. Catalog withdrawal affects every case in the workspace |
| [5 · Operations](Documentation/Acceptance/PHASE-5.md) | Isolated restore, local CI and alerts | Rehearse recovery with a backup grant or run `pnpm ci:local` |

## How the pieces fit together

The word **knowledge** describes several different things here. Follow where the information goes to understand what changes after a command.

| Path | Input and processing | What persists |
| --- | --- | --- |
| `demo` | Local Markdown → word matching → template with citations | Nothing between runs |
| `knowledge:ingest` → `knowledge:ask` | Reviewed web page → searchable passages → quoted evidence | Versions, passages and source records in `data/knowledge.sqlite` |
| `model` or `jobs` | Approved examples → training updates → generated text | Model weights in checkpoint files. Supervised job metadata in `data/training/registry.sqlite` |
| `cases` | Synthetic finding + pinned catalog → rule checks → human review | Private inputs, SQLite evidence and audit records in `.jc-cases/`. Public fixtures in `.jc-public/` |
| `recovery` | Authorized pilot snapshot → isolated copy → report replay | Private copies in `.jc-recovery/`. Separate AI databases and checkpoints are outside this drill |

**Retrieval** looks up passages at question time. **Training** changes model weights. **Retrieval-augmented generation (RAG)** supplies retrieved evidence to a response generator. Here the response generator uses a template. Ingesting a page lets the knowledge command find it. It does not teach the Transformer, update the security catalog or change what `demo` searches.

Git ignores the local data directories. A Git push saves the code and tracked documentation. It does not back up your cases, web database or trained checkpoints.

## Persistent internet knowledge

This optional example uses the network for the first command. It fetches one registered page and writes local data. The next two commands read the stored passages. You can skip this section for the offline pilot.

```sh
pnpm knowledge:ingest sqlite-appropriate-uses
pnpm knowledge:search "when should I use SQLite for local storage"
pnpm knowledge:ask "When should I use SQLite for local application storage?"
```

Use `search` to see the passages and `ask` to see how they are assembled into a response. Look for `modelUsed: false`. A new page needs review before ingestion. Refresh is manual. An arbitrary URL or GitHub repository cannot be passed to `ask` for automatic learning.

TASK-015 adds reviewed single-page onboarding to TASK-013's persistent ingestion. SQLite's “Appropriate Uses For SQLite” remains the initial approved source. New eligible technology HTML URLs can be submitted, reviewed, previewed and committed without editing source code. Follow the [source operations guide](Documentation/Knowledge/SOURCE-OPERATIONS.md) for JSON examples, rights review, commands and recovery. Public access alone is not reuse permission.

`pnpm knowledge:ingest sqlite-appropriate-uses` preserves the reviewed-source shortcut. Fetching now uses public-IPv4 DNS/connection pinning, exact-URL scope, TLS validation, bounded retries, 15-second request deadlines and a 2 MB response limit. Compressed responses and IPv6-only sources are unsupported. Refresh is rate-limited (at least 60 seconds) and checks disk space. Text extraction, deterministic chunks and hashing precede transactional publication. Unchanged refreshes audit without duplicating content; changed versions supersede prior passages; failures preserve active content. New sources require `pnpm sources preview ID` followed by `pnpm sources commit ID HASH`.

`pnpm knowledge:search "query"` searches active passages through SQLite FTS5 and returns JSON containing passage text, source URL, publisher, license declaration and evidence URL, fetch time, content hash, document version, and rank.

`pnpm knowledge:ask "question"` opens the existing database read-only and uses the shared grounded planner with the approved `technology-sqlite` profile. It returns `mode: "source-backed-template"` and `modelUsed: false`: citations are verbatim passages, with a fixed recommendation to review them, not learned answers. It does not fetch pages, train/load a model, or execute source instructions. Ingest first if the database does not exist; `JC_KNOWLEDGE_DB` also selects the prompt database.

Selected passages carry stable database-local chunk/document IDs, chunk and document hashes, document version, fetch/ingestion and retrieval times, and license evidence. Unknown publication/registration times are omitted. Both before and after response assembly, the planner checks those exact passages' active state/content/provenance; a concurrent refresh or withdrawal yields `stale_evidence`. Merely changing search rank does not invalidate evidence. Empty/unmatched queries return `insufficient_evidence`; invalid response schemas or citation IDs return `invalid_citation`.

FTS5 scores are raw, lower-is-better scores tagged `sqlite-fts5`; they are not compared to the local demo's lexical thresholds. Profile filtering occurs before limiting results. Prompt query terms are stop-word filtered, bounded and quoted for FTS matching. Keyword matches and citation membership do not prove semantic relevance or factual correctness. Retrieved text remains untrusted evidence.

The SQLite file is ignored by Git and intended as local operational data. Model checkpoints remain separate. Ingested text is not automatically approved as training data. New registrations require recorded source-specific rights and robots review. Use `JC_KNOWLEDGE_PROFILE=technology-your-profile` for custom-source prompts. `pnpm sources` provides submit, policies, review, preview, commit, withdraw, reactivate, list, audit, health and backup commands. No background crawl or training is triggered.

## How the current demo works

```text
Application-planning request
    → Read-only planning agent
    → Lexical search over active local passages
    → Evidence packet: passages, source metadata, warnings
    → Fixed-weight encoder + template response adapter
    → Citation and evidence-freshness checks
    → JSON response and in-memory request log
```

1. **Load the knowledge profile.** Each invocation reads 12 explicitly listed Markdown documents from `corpus/technology-typescript-web/` into an in-memory store. Front matter identifies the source, publisher, license/access context, and publication date. Paragraphs become chunks with identifiers and ingestion metadata.
2. **Retrieve evidence.** The request is matched against active chunks using deterministic lexical scoring. The demo returns up to three passages above its score threshold. This is word-based retrieval; embeddings and a vector database are not implemented.
3. **Construct the response.** The planner passes the request and evidence to `TransformerPlanAdapter`. That adapter runs the fixed-weight encoder, copies retrieved passages into citations, and supplies a fixed review recommendation. The numerical encoder output does not generate the recommendation text.
4. **Validate and return.** Citation IDs must refer to supplied evidence. Exact lifecycle/content/provenance checks detect changes to selected passages during inference without depending on search rank. The agent records the request ID, status, and selected passage IDs in memory.

This exercises the retrieval-augmented generation (RAG) wiring. The separate decoder supports learned text generation, but this demo still uses templates. The agent cannot edit applications, run shell commands, deploy software, or fetch internet sources.

### Reading the output

| Field/status | Meaning |
| --- | --- |
| `grounded` | The response passed the current structure and citation-ID checks; this is not a guarantee of factual correctness. |
| `plan.taskSummary` | The submitted request. |
| `plan.citations` | Passage IDs and quoted fixture content. |
| `plan.recommendations` | The current template recommendation. |
| `plan.uncertainties` | Prototype limitations and retrieval warnings. |
| `evidence` | Retrieved content, scores, ranks, source information, and timestamps. |
| `insufficient_evidence` | No passage met the retrieval threshold. |
| `stale_evidence` | Selected evidence became inactive or changed during inference. |
| `invalid_citation` | Model output failed response validation, including unknown citation IDs. |

For example, an unsupported request can exercise the insufficient-evidence path:

```sh
pnpm demo "Recommend an authentication approach for an undocumented protocol"
```

### Where the knowledge comes from

The corpus is synthetic, internally authored evaluation material. Its `example.invalid` URLs are fixture identifiers, not independently verified internet sources. It has no automatic refresh schedule. The store exposes update and withdrawal operations, but the CLI rebuilds it from the local files on every run; logs and indexed state are not persisted.

To change a demonstration passage, edit its Markdown file and rerun the demo. Adding a document also requires adding its ID to the explicit list in `src/app/demo.ts`; the directory is not automatically scanned. Modifying this corpus does not train either model.

## How the trainable model works

### Apple Silicon experiment

The [Apple Silicon walkthrough](Documentation/Acceptance/APPLE-001.md) covers the Accelerate backend, four-book corpus, million-parameter trial and local Qwen comparison. On arm64 macOS with Node 26.1.0 and the pinned files, use `pnpm apple:profile`, `pnpm apple:train` and `pnpm apple:compare RUN`. The larger model fit comfortably in memory but failed language qualification. Existing commands still use the portable TypeScript implementation.

### Natural English prose trial

The [AI-008–014 walkthrough](Documentation/Acceptance/AI-008-014.md) explains the pinned fable corpus, larger vocabulary, two model sizes and resumable training. The selected model scored 0/8 on reading and 0/6 on unseen endings. Specialist training stayed blocked. Use the walkthrough for the local commands and limits.

### Larger English experiment

Run `pnpm english:train` locally, then `pnpm english:evaluate RUN` using the printed run directory. The [coherence report](Documentation/Acceptance/ENGLISH-001.md) includes every prompt and completion from the second model. It reproduced six familiar passages verbatim and failed all six outside prompts. General English generation remains experimental.

### Controlled language trial

The [AI-001–007 results](Documentation/Acceptance/AI-001-007.md) cover subword tokenization, two model sizes, English pretraining, defensive instruction tuning and an experimental retrieval path. Run `pnpm ai:train` then `pnpm ai:evaluate RUN` with the printed run directory. The selected model answered 0/20 probes correctly. The experimental planner therefore returns cited templates. No checkpoint was promoted.

### Defensive cybersecurity exercise

**Latest result:** The [expanded training experiment](Documentation/Acceptance/DEFENSE-V2.md) reduced validation loss but produced no useful answers on 16 unfamiliar prompts. Both checkpoints remain experimental.

Run `pnpm train:defense:v2` to train a fresh model on 120 examples. To compare both versions, use `pnpm evaluate:defense V1_CHECKPOINT V2_CHECKPOINT` with the two local checkpoint paths on the same Node runtime used for training.

Run `pnpm train:defense` to train a fresh decoder for 600 updates on [original synthetic review examples](src/training/defense.ts). Each run creates a new ignored directory under `data/`. Use the printed checkpoint path in place of `CHECKPOINT`.

```sh
pnpm model generate CHECKPOINT "Missing proof?"
pnpm model generate CHECKPOINT "What if the evidence is incomplete?"
```

The first prompt appears in training. The second checks whether the model can handle a paraphrase. In the initial run it reproduced the first answer and produced incoherent text for the second. Validation loss fell from 6.008 to 5.256 on six separate examples. This tiny exercise demonstrates memorization. It cannot guide live assessments or reliably answer new questions.

Training covers scope, evidence handling, access control, privacy, remediation and retest documentation. No target interaction, internet ingestion, benchmark scoring or pilot integration occurs. The local report and checkpoint are separate from the job registry. The original `model resume` command expects the pattern dataset and cannot resume this exercise.

For a short, offline look at the model without training, run `pnpm build` then `pnpm research:profile`. It checks batch order and compares eight generated tokens with a reference calculation on synthetic examples. Matching tokens means the two calculations agree. It tells you nothing about coding ability.

TASK-016 adds [reviewed datasets and supervised training jobs](Documentation/Training/JOBS.md). The first approved domain is **application architecture**. Original project-authored examples are separated into train/validation/test groups, with a separate frozen 30-case answer-quality benchmark. `pnpm jobs` provides freeze, export/preview, approve, submit, start, cancel, resume, status and one-time test operations. Metadata lives in `data/training/registry.sqlite`; weight checkpoints remain separate files.

The short 10-update baseline completed under a 60-second/1 GiB budget, with validation NLL 5.86 → 4.63 and held-out loss 4.64. This is pipeline evidence, **not useful learned explanations**; the answer-quality benchmark remains unscored. See [acceptance evidence](Documentation/Acceptance/TASK-016-domain-dataset-evaluation.md). Website ingestion never triggers training automatically, and retrieved content requires separate training permission.

The separate implementation under `src/model/trainable/` provides the building blocks for learning next-token probabilities:

```text
UTF-8 text → byte tokens → token + position embeddings
    → causal Transformer blocks → vocabulary logits
    → masked next-token loss → backward gradients
    → clipped AdamW optimizer updates → checkpoint files
```

- **Tokenizer:** preserves case, whitespace, and valid Unicode through UTF-8 bytes. The vocabulary contains 256 byte values plus PAD, BOS, and EOS. Invalid generated UTF-8 decodes with replacement characters.
- **Parameters:** named Float64 arrays hold weights and gradients. Seeded initialization is reproducible, and gradients can be accumulated and cleared.
- **Decoder:** the default configuration uses a 64-token context, width 32, two blocks, four attention heads, and feed-forward width 128. Each block contains causal self-attention, residual connections, normalization, and a feed-forward network. Causal masking prevents a position from using future tokens.
- **Loss:** masked cross-entropy compares each position's logits with its next-token target. Padding contributes no loss or gradient.
- **Backward pass:** composes explicit numerical derivatives and accumulates parameter gradients. Training caches belong to one model and can be consumed once. Evaluation leaves weights and gradients unchanged.

A training example shifts tokens by one position: inputs `BOS, A, B` predict targets `A, B, EOS`. The loss measures how well the model predicts those targets; gradients describe how changing weights would affect that loss. AdamW applies those changes after global-norm clipping.

Run `pnpm train:toy` to load the original local `datasets/synthetic-pattern-v1.json` fixture and train the decoder for 200 AdamW steps. It prints configuration, dataset hash, loss curve, and pass/fail results. The repeating text verifies learning mechanics, not real-world competence. Training has step/time/memory limits and cancellation between steps. No database or checkpoint is written: weights exist in memory only. The demo still uses the earlier encoder/template adapter.

### Save, resume, and generate (TASK-012)

The separate `model` CLI uses the same frozen synthetic dataset without changing `train:toy`:

```sh
pnpm model train data/pattern.json 200 11
pnpm model resume data/pattern.json 25
pnpm model generate data/pattern.json "abc "
pnpm model experiment data/task012 Documentation/Acceptance/TASK-012-experiment.json
```

`train` starts a new model (optional steps/seed default to 200/11); `resume` loads full state and performs the specified number of additional steps (default 200). Both write the chosen checkpoint path every 25 cumulative steps and on normal/cancellation/resource stops. SIGINT/SIGTERM cancel between updates and save the last complete state; a resource/cancellation stop exits with code 2. Invalid data or I/O errors exit with code 1 and do not replace the prior valid checkpoint. The requested path is replaced on successful saves; use different paths to keep separate runs.

Checkpoints are versioned JSON with canonical sorted-key SHA-256 checksums, named weights, optimizer moments/options/step, RNG states, dataset/batch hashes and order/cursor, runtime and metrics. Validation occurs before restore. A sibling temporary file is flushed and validated before atomic rename. Limits are 32 MiB per file and 500,000 parameter elements; the default model has 44,355. Resume requires the same Node version and matching manifest/batching identity. Evaluation can load weight-only checkpoints through the library without optimizer state. Checksums detect corruption, not authenticity of untrusted files.

`generate` returns only the continuation, defaults to greedy decoding, stops at EOS or 64 new tokens, and slides the context window. The library additionally supports seeded temperature/top-k sampling; it never emits PAD/BOS. Output is ungrounded experimental text, not an accepted implementation plan. Generated invalid UTF-8 bytes decode as replacement characters.

`experiment` runs seeds 11/22/33 for 200 updates each, measures validation every 25, selects the lowest validation-loss checkpoint, then evaluates test once per selected model. All three passed the required 10% validation improvement and reproduced `abc abc abc ` after reload. These held-out patterns are intentionally near-duplicates, not realistic generalization evidence. See [acceptance results](Documentation/Acceptance/TASK-012-checkpoints-generation.md).

Back up the knowledge database, training registry at `data/training/registry.sqlite` and referenced checkpoint files together. Git ignores local data.

## Verification

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm evaluate
pnpm ci:local
```

At Phase 5, **116 tests passed** on Node 22.16.0 and 26.1.0. The local CI command checks the locked tool versions and runs a clean build and tests using installed dependencies. A successful run still reports `release: blocked`. Technical checks and independent release approval are separate.

The original 86 tests covered persistent prompt provenance, read-only database/CLI behavior, profile isolation, refresh/withdrawal and ranking changes during inference, untrusted-source handling, checkpoint corruption/failure handling, exact multi-batch resume, bounded generation, read-only evaluation, dataset validation, optimizer numerics, bounded training, tokenizer round trips, kernel/full-model gradients, causal masking, batch isolation, padding, ingestion, retrieval, and response validation. Later tests cover case permissions, evidence integrity, release changes, recovery and alerts. Gradient checks compare backward results with numerical perturbations.

`pnpm evaluate` prints five synthetic request fixtures, their responses, retrieval recall@3/nDCG@3, provenance checks, citation-ID checks, and insufficient-evidence behavior. Citation identity does not establish semantic support. Passing these checks does not demonstrate general application-building ability. The `lint` script currently repeats TypeScript checking rather than running a separate style linter.

## Repository map

| Path | Purpose |
| --- | --- |
| `src/app/` | CLI and local demonstration assembly |
| `src/security/` | Grants, evidence custody, advisory comparisons, review rules and recovery |
| `scripts/ci.ts` | Local clean-build verification |
| `src/agent/` | Read-only request orchestration and logs |
| `src/knowledge/` | Markdown ingestion, lifecycle records, and lexical retrieval |
| `src/knowledge/sqlite-store.ts` | Persistent versions, audits, FTS5 passages, and provenance |
| `src/knowledge/internet-ingest.ts` | Approved-source network policy, fetch, HTML extraction, and chunking |
| `src/rag/` | Evidence assembly and response validation |
| `src/model/transformer.ts` | Existing fixed-weight encoder and template adapter |
| `src/model/trainable/` | Byte tokenizer, parameters, numerical kernels, causal decoder, and generation |
| `src/training/` | Dataset manifests, masked loss, AdamW, bounded training, and checkpoint persistence |
| `src/evaluation/` | Synthetic request fixtures and evaluation metrics |
| `corpus/` | Local Markdown demonstration knowledge |
| `test/` | Automated verification |
| `Documentation/` | Project scope, architecture, approved tasks, and session memory |

## Next milestones

**Current decision: keep the pilot manual and synthetic.** Phases 0–5 delivered the tooling. Independent reviewers still need to measure accuracy and review time, review security and dependencies, agree on recovery and load targets, and sign off before release. The optional B16 experiment would study local AI drafting. No model has been authorized to make review decisions.

The [AI coworker roadmap](Documentation/Project/FUTURE-CODING-AGENT-ROADMAP.md) describes the longer-term goal of researching across domains and safely inspecting, editing and testing code. The gap today includes useful learned explanations, connecting a validated model to retrieved evidence and giving an agent controlled workspace tools. Medical research is a future area of interest. There is no clinical capability.

**If you are returning after a break**, read the [technical handover](Documentation/SessionMemory/TECHNICAL-HANDOVER.md) for current decisions, the [engineering backlog](docs/engineering-review/10-engineering-backlog.md) for B01–B16, and the [future roadmap](Documentation/Project/FUTURE-CODING-AGENT-ROADMAP.md) for the original product direction. Older acceptance records describe their own milestone. Their “next” steps may already be complete.

TASK-001–016 are delivered. The security pilot takes priority over further training and workspace tools. See the [task register](Documentation/Tasks/README.md) and [technical handover](Documentation/SessionMemory/TECHNICAL-HANDOVER.md).

Continuous internet refresh, useful learned application planning, semantic conflict detection, and application-editing tools remain future work. The long-term direction keeps current domain knowledge in the governed knowledge layer rather than attempting to train on the entire internet.
