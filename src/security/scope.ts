export const actions = ["import", "read", "reference", "export", "draft", "approve", "impact", "activate", "rollback", "backup"] as const;
export type Action = typeof actions[number];
export type CaseId = "A" | "B";

export function isCase(value: unknown): value is CaseId {
  return value === "A" || value === "B";
}

export function isAction(value: unknown): value is Action {
  return actions.some(a => a === value);
}

export function exact(value: unknown, fields: string[]): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(k => Object.hasOwn(value, k));
}

export class Denied extends Error {
  constructor(readonly reason: "invalid" | "scope" | "revoked" | "expired" | "revision" | "unavailable") {
    super("Operation denied.");
  }
}

// The owner-only filesystem authenticates the single local operator.
// No request can supply an actor, purpose, output directory or resource path.
export function authorize(value: unknown, id: CaseId, action: Action, revision: number, now: number) {
  if (!exact(value, ["case", "purpose", "revision", "from", "until", "revoked", "allow", "exclude"])
    || value.purpose !== "synthetic-review" || !isCase(value.case)
    || !Number.isSafeInteger(revision) || revision < 1 || typeof value.revoked !== "boolean"
    || typeof value.from !== "number" || !Number.isSafeInteger(value.from)
    || typeof value.until !== "number" || !Number.isSafeInteger(value.until)
    || value.from >= value.until || !Number.isSafeInteger(now)
    || !Array.isArray(value.allow) || !value.allow.every(isAction)
    || !Array.isArray(value.exclude) || !value.exclude.every(isAction)) throw new Denied("invalid");
  if (value.revoked) throw new Denied("revoked");
  if (value.case !== id || value.exclude.includes(action) || !value.allow.includes(action)) throw new Denied("scope");
  if (value.revision !== revision) throw new Denied("revision");
  if (now < value.from || now >= value.until) throw new Denied("expired");
}
