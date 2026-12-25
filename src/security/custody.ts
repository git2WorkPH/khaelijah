import { createHmac, randomBytes, createHash } from "node:crypto";
import { lstatSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { artifact, createPrivate, directory, privateFile, readBounded, reference, requireCatalog } from "./files.js";
import { authorize, Denied, isAction, isCase } from "./scope.js";
import { catalog, render } from "./review.js";

const hash = (s: string) => createHash("sha256").update(s).digest("hex");

// Closed set of project-authored synthetic releases. No external manifests.
function manifest(version:string) {
  if (version!=="manual-1" && version!=="manual-2") throw new Denied("invalid");
  return {version,source:"catalog-v1",sourceDigest:"8dbfb678c6c48b8cf80b8934fff32f32bf488579d365115f4464182130da8eda",rights:"synthetic-review",
    ruleVersion:1,renderer:2,prompt:null,model:null,training:false,automation:false,
    queue:version==="manual-1" ? "exceptions" : "all"};
}

function requireEligible(root:string, release:string) {
  if (manifest(release).sourceDigest!==hash(catalog)) throw new Denied("revision");
  requireCatalog(root);
}

// Attached rollback-journal databases commit together on one local filesystem.
function connect(root: string) {
  const main = join(root, "cases.sqlite"), audit = join(root, "audit.sqlite");
  for (const file of [main, audit]) {
    privateFile(file);
    for (const ext of ["-journal", "-wal", "-shm"]) if (lstatSync(file + ext, { throwIfNoEntry: false })) privateFile(file + ext);
  }
  const db = new DatabaseSync(main, { timeout: 2000 });
  try {
    db.prepare("ATTACH DATABASE ? AS audit").run(audit);
    db.exec("PRAGMA trusted_schema=OFF; PRAGMA journal_mode=DELETE; PRAGMA audit.journal_mode=DELETE; PRAGMA synchronous=FULL; PRAGMA audit.synchronous=FULL");
    return db;
  } catch (e) { db.close(); throw e; }
}

export function initialize(root: string) {
  directory(root, true);
  createPrivate(join(root, "key"), randomBytes(32).toString("hex"));
  for (const file of ["cases.sqlite", "audit.sqlite"]) createPrivate(join(root, file), "");
  using db = connect(root);
  db.exec(`BEGIN IMMEDIATE;
    CREATE TABLE evidence(id TEXT, revision INTEGER, payload TEXT NOT NULL, digest TEXT NOT NULL, policy TEXT NOT NULL, PRIMARY KEY(id, revision)) STRICT;
    CREATE TABLE events(seq INTEGER PRIMARY KEY, detail TEXT NOT NULL, mac TEXT NOT NULL) STRICT;
    CREATE TABLE audit.head(singleton INTEGER PRIMARY KEY CHECK(singleton=1), seq INTEGER NOT NULL, mac TEXT NOT NULL) STRICT;
    INSERT INTO audit.head VALUES(1,0,'');
    COMMIT`);
}

function ledger(db: DatabaseSync, root: string) {
  const key = readBounded(join(root, "key"), 64);
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Denied("unavailable");
  const sign = (seq: number, prior: string, detail: string) =>
    createHmac("sha256", key).update(JSON.stringify([seq, prior, detail])).digest("hex");
  let seq = 0, prior = "";
  const recorded = new Map<string, string>();
  const approvals = new Map<string,string>();
  const active = new Map<string,string>();
  const reports = new Map<string,{id:string,revision:number,release:string,digest:string}>();
  for (const row of db.prepare("SELECT * FROM events ORDER BY seq").iterate()) {
    if (row.seq !== ++seq || typeof row.detail !== "string" || row.mac !== sign(seq, prior, row.detail))
      throw new Denied("unavailable");
    prior = row.mac;
    const event = JSON.parse(row.detail);
    if (event.result==="allowed" && ["activate","rollback"].includes(event.action)) {
      active.set(event.id,event.release);
      approvals.delete(event.id);
    }
    if (event.result==="allowed" && ["draft","approve"].includes(event.action))
      reports.set(event.digest,{revision:event.revision,release:event.release ?? "legacy",digest:event.digest,
        id:event.id});
    if (event.action === "approve" && event.result === "allowed") approvals.set(event.id,event.digest);
    if (["draft","approve","import"].includes(event.action) && event.result!=="allowed") approvals.delete(event.id);
    if (event.action === "import" && event.result === "allowed")
      recorded.set(event.id + "/" + event.revision, event.digest + event.policy);
  }
  const head = db.prepare("SELECT seq,mac FROM audit.head WHERE singleton=1").get();
  if (head?.seq !== seq || head.mac !== prior || seq >= 10000) throw new Denied("unavailable");
  for (const row of db.prepare("SELECT * FROM evidence").iterate()) {
    const k = row.id + "/" + row.revision;
    if (typeof row.payload !== "string" || hash(row.payload) !== row.digest
      || recorded.get(k) !== row.digest + String(row.policy)) throw new Denied("unavailable");
    recorded.delete(k);
  }
  if (recorded.size) throw new Denied("unavailable");
  const append = (detail: string) => {
    const mac = sign(seq + 1, prior, detail);
    db.prepare("INSERT INTO events VALUES(?,?,?)").run(seq + 1, detail, mac);
    if (db.prepare("UPDATE audit.head SET seq=?,mac=? WHERE singleton=1").run(seq + 1, mac).changes !== 1)
      throw new Denied("unavailable");
  };
  return {append, approvals, active, reports};
}

// Holds both rollback-journal stores stable during the synchronous copy.
export function inspectRecovery<T>(root:string, copy:(counts:{events:number,evidence:number})=>T) {
  directory(root);
  using db=connect(root);
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const schema of ["main","audit"])
      if (db.prepare("PRAGMA "+schema+".integrity_check").get()?.integrity_check!=="ok")
        throw new Denied("unavailable");
    const {active,reports}=ledger(db,root);
    const publicRoot=join(root,"..",".jc-public");
    for (const release of ["manual-1","manual-2",...active.values()]) requireEligible(publicRoot,release);
    for (const report of reports.values()) {
      if (report.release!=="legacy") requireEligible(publicRoot,report.release);
      if (!db.prepare("SELECT 1 FROM evidence WHERE id=? AND revision=?").get(report.id,report.revision))
        throw new Denied("unavailable");
    }
    const rows=db.prepare("SELECT id,max(revision) AS revision FROM evidence GROUP BY id").all();
    if (!rows.length) throw new Denied("invalid");
    for (const name of readdirSync(root))
      if (name.endsWith(".json") && !rows.some(row=>name===row.id+".json" || name===row.id+".grant.json"))
        throw new Denied("scope");
    for (const row of rows) {
      if (!isCase(row.id)) throw new Denied("invalid");
      const raw=readBounded(join(root,row.id+".grant.json"));
      authorize(JSON.parse(raw),row.id,"backup",Number(row.revision),Date.now());
      authorize(JSON.parse(raw),row.id,"read",Number(row.revision),Date.now());
      const latest=db.prepare("SELECT payload FROM evidence WHERE id=? AND revision=?").get(row.id,Number(row.revision));
      if (artifact(root,row.id)!==latest?.payload) throw new Denied("revision");
      if (db.prepare("SELECT policy FROM evidence WHERE id=? AND revision=?").get(row.id,Number(row.revision))?.policy!==hash(raw))
        throw new Denied("scope");
    }
    return copy({events:Number(db.prepare("SELECT count(*) n FROM events").get()!.n),
      evidence:Number(db.prepare("SELECT count(*) n FROM evidence").get()!.n)});
  } finally { db.exec("ROLLBACK"); }
}

export function execute(root: string, args: readonly string[], now = Date.now) {
  directory(root);
  using db = connect(root);
  db.exec("BEGIN IMMEDIATE");
  const {append, approvals, active, reports} = ledger(db, root);
  const [action, id, version] = args;
  const revision = Number(version);
  const base = { actor: "local-owner", action: isAction(action) ? action : "invalid",
    id: isCase(id) ? id : "invalid", revision: Number.isSafeInteger(revision) ? revision : 0,
    at: Date.now(), parser: 1 };
  let policy = "", destination = "", output = "", digest = "";
  let release = active.get(id ?? "") ?? "manual-1";
  const publicRoot = join(root,"..",".jc-public");
  db.exec("SAVEPOINT operation");
  try {
    if (args.length !== (["approve","activate","rollback"].includes(action ?? "") ? 4 : 3) || !isAction(action) || !isCase(id) || String(revision) !== version)
      throw new Denied("invalid");
    const check = () => {
      const instant = now();
      const raw = readBounded(join(root, id + ".grant.json"));
      const grant: unknown = JSON.parse(raw);
      if (JSON.stringify(grant) !== raw) throw new Denied("invalid");
      const current = hash(raw);
      if (policy && policy !== current) throw new Denied("revision");
      policy = current;
      authorize(grant, id, action, revision, instant);
      if (action==="impact" || action==="activate" || action==="rollback") {
        authorize(grant,id,"read",revision,instant);
        authorize(grant,id,"reference",revision,instant);
      }
      if (action==="draft" || action==="approve") {
        authorize(grant,id,"read",revision,instant);
        authorize(grant,id,"reference",revision,instant);
        authorize(grant,id,"draft",revision,instant);
      }
    };
    check();
    if (action==="backup") {
      // Only the recovery command can copy a snapshot. This records the grant check.
      output="authorized";
    }
    const latest = db.prepare("SELECT * FROM evidence WHERE id=? ORDER BY revision DESC LIMIT 1").get(id);
    if (latest && (Number(latest.revision) > revision || (latest.revision === revision && latest.policy !== policy)))
      throw new Denied("revision");
    if (action==="backup") {
      if (latest?.revision!==revision) throw new Denied("revision");
    } else if (action==="impact") {
      let eligible=true;
      try { requireEligible(publicRoot,release); } catch { eligible=false; }
      output=JSON.stringify({source:"catalog-v1",eligible,active:release,
        releases:["manual-1","manual-2"].map(manifest),
        reports:[...reports.values()].filter(r=>r.id===id)});
    } else if (action==="activate" || action==="rollback") {
      const target=manifest(args[3]!);
      if (target.version===release || (action==="rollback")!==(target.version==="manual-1"))
        throw new Denied("revision");
      requireEligible(publicRoot,target.version);
      release=target.version;
      output=JSON.stringify(target);
    } else if (action === "reference") {
      output = reference(join(root, "..", ".jc-public"));
    } else if (action === "import") {
      const raw = artifact(root, id, true);
      digest = hash(raw);
      if (latest?.revision === revision && latest.digest !== digest) throw new Denied("revision");
      db.prepare("INSERT OR IGNORE INTO evidence VALUES(?,?,?,?,?)").run(id, revision, raw, digest, policy);
    } else if (action==="draft" || action==="approve") {
      if (latest?.revision!==revision || !String(latest.payload).startsWith('{"version":'))
        throw new Denied("revision");
      const verify = () => {
        requireEligible(publicRoot,release);
        if (artifact(root,id)!==latest.payload) throw new Denied("revision");
      };
      verify();
      const history = db.prepare("SELECT revision,digest,payload FROM evidence WHERE id=? ORDER BY revision")
        .all(id).map(row=>({revision:Number(row.revision),digest:String(row.digest),payload:String(row.payload)}));
      const pinned=manifest(release);
      const report=JSON.parse(render(id, history));
      if (report.ruleVersion!==pinned.ruleVersion || report.renderer!==pinned.renderer ||
        report.source!==pinned.source) throw new Denied("revision");
      if (pinned.queue==="all") {
        const queued=new Set(report.reviewQueue.map((item:{observation:string})=>item.observation));
        for (const row of report.observations)
          if (!queued.has(row.observation))
            report.reviewQueue.push({observation:row.observation,reasons:["manual review"]});
      }
      const draft = JSON.stringify({...report,manifest:pinned});
      digest = hash(JSON.stringify([policy,catalog,draft]));
      if (action==="approve" && args[3]!==digest) throw new Denied("revision");
      output = action==="approve" ? "approved" :
        JSON.stringify({digest,approved:approvals.get(id)===digest,report:JSON.parse(draft)});
      verify();
    } else {
      if (latest?.revision !== revision) throw new Denied("revision");
      output = String(latest.payload);
      if (action === "export") {
        destination = join(root, id + "-" + revision + ".export.json");
        if (lstatSync(destination, { throwIfNoEntry: false })) throw new Denied("revision");
      }
    }
    digest ||= hash(output);
    check();
    if (action==="activate" || action==="rollback" || action==="draft" || action==="approve")
      requireEligible(publicRoot,release);
  } catch (error) {
    db.exec("ROLLBACK TO operation");
    append(JSON.stringify({ ...base, policy, result: error instanceof Denied ? error.reason : "unavailable" }));
    db.exec("COMMIT");
    throw new Denied("unavailable");
  }
  append(JSON.stringify({ ...base, policy, digest, release, result: "allowed" }));
  db.exec("COMMIT");
  if (destination) {
    createPrivate(destination, output);
    return "exported";
  }
  return output || "imported";
}
