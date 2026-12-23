# Phase 1 — B03 through B06

Owner approved the [security backlog](../../../docs/engineering-review/10-engineering-backlog.md) Phase 1, including verified merge and push. The synthetic exercise missed two required denials. Existing knowledge commands assume a trusted curator and cannot enforce case permissions.

Add a dedicated local synthetic review command, central deny-by-default policy, restricted snapshot publication, protected files and transactional custody with an external audit checkpoint. Separate this from existing demo, source and research paths to preserve compatibility. No live data, new packages, migration or removal. Keep all prior tests and add denial, isolation, interruption, audit and CLI tests. Recover by returning to the previous release and preserving the private directory for investigation. See [task](../../Tasks/Approved/PHASE-1.md).
