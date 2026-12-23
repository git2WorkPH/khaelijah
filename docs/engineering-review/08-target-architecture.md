# Proposed target architecture

Use a TypeScript modular monolith with a local CLI, a deterministic workflow and isolated public-source maintenance. Start with synthetic offline imports. Reuse SQLite and existing interfaces where their guarantees fit. The diagrams show proposed capabilities. No live assessment tools or external model calls are part of this design.

## Component flow

```mermaid
flowchart LR
  User[Operator] --> CLI[Local command handler]
  CLI --> Policy[Identity and case policy]
  Policy --> Flow[Case workflow]
  Flow --> Intake[Validate and deduplicate artifacts]
  Intake --> Cases[(Private case records)]
  Flow --> Check[Claim verifier]
  Cases --> Check
  KB[(Approved public snapshot)] --> Check
  Check --> Render[Deterministic report]
  Check -. Optional scoped draft .-> Model[Local model port]
  Model --> Recheck[Validate draft claims]
  Recheck --> Render
  Render --> Release[Reviewer and release policy]
  Release --> Output[Versioned local report]
  Flow --> Audit[Decision log]
  Release --> Audit
  Audit --> Metrics[Aggregate local evaluation]
```

A command handler validates typed inputs and acquires an actor context. Policy checks bind case, approved purpose, permitted actions, evidence set, validity interval, exclusions, output location and revision. Denial takes precedence over grants. Recheck on resume, every privileged operation and release. Record policy version and reason even for denial. If the audit sink fails, block release.

The case store owns engagement, grant, artifact, observation, finding, claim, evidence link, disposition, reviewer decision, report revision and retest records. Use foreign keys scoped by case, unique import identities and optimistic revision checks. Keep originals in a protected local area, with hashes and parser versions. An approved duplicate links to its predecessor. A correction supersedes an earlier record. Every conclusion must resolve back to original evidence and a reproducible rule or reviewed decision.

Reuse SQLite for a separate private case file because the public updater must have no access to case data. Enforce separation with process permissions and filesystem policy. Give the case workflow read-only public snapshots. Keep training registry and research artifacts outside both runtime roles. No additional database server is needed.

## Workflow lifecycle

```mermaid
stateDiagram-v2
  [*] --> Received
  Received --> Denied: invalid scope
  Received --> Admitted: valid scope
  Admitted --> Quarantined: invalid input
  Admitted --> Reviewing: validated import
  Reviewing --> Waiting: conflict or incomplete
  Waiting --> Reviewing: revised evidence
  Reviewing --> Draft: checked claims
  Draft --> Waiting: review changes
  Draft --> Released: independent approval and recheck
  Released --> Reopened: changed evidence or retest
  Reopened --> Reviewing: new revision
  Reviewing --> Stopped: revoked or cancelled
  Draft --> Stopped: expired or revoked
  Stopped --> [*]
```

Persist transitions with their audit event in one transaction. Bind idempotency to case, artifact hash, parser and policy revision. Never replay a release automatically after a crash. Reconcile staged exports against the recorded digest and renew approval when content changes. Use bounded retries for transient local reads only. Every state observes cancellation and expiry. Routing to a reviewer pauses work.

## Security and trust boundaries

```mermaid
flowchart TB
  subgraph Public["Untrusted public zone"]
    Feed[Public feeds and vendor publications]
  end
  subgraph Maintenance["Restricted maintenance identity"]
    Fetch[Allowlisted refresh] --> Quarantine[Validate format and origin]
    Quarantine --> Publish[Approve version]
  end
  Feed --> Fetch
  Publish --> Snapshot[(Read-only public snapshot)]
  subgraph Private["Private local zone with egress denied"]
    Scope[Policy] --> Intake[Offline intake]
    Intake --> Store[(Case evidence)]
    Store --> Verify[Validation and review]
    Verify --> Out[Controlled release]
    Verify --> Log[Protected local audit]
  end
  Snapshot --> Verify
  subgraph Research["Separate research identity"]
    Cleared[Cleared datasets] --> Eval[Offline evaluation]
  end
```

The diagram permits data movement into the case zone only from approved public snapshots and authorised intake. No case-to-search, case-to-training or model-to-tool route exists. A future model gateway should receive minimal evidence, pin the approved local version, enforce context/time limits and require structured output. Any error returns a labelled deterministic draft or an explicit unavailable state.

Avoid generic tool dispatch. The pilot can import existing results under a fixed schema. Any future execution capability requires a separate proposal covering explicit permissions, independent isolation tests, revocation and human oversight. No prompt may grant authority. An API becomes justified only when shared access requirements and identity controls are agreed.
