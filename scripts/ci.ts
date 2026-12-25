import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root=mkdtempSync(join(realpathSync(tmpdir()),"jc-ci-"));
try {
  const lock=createHash("sha256").update(readFileSync("pnpm-lock.yaml")).digest("hex");
  const manifest=JSON.parse(readFileSync("package.json","utf8"));
  if (lock!=="cc51d69bbe06b63fea0cc5f53fd3609dbf5cadd7d4f472c862739fba62748b08" ||
    manifest.packageManager!=="pnpm@12.21.0" || manifest.dependencies ||
    JSON.stringify(manifest.devDependencies)!==JSON.stringify({"@types/node":"^26.6.2",typescript:"^5.7.3"}))
    throw new Error();
  for (const [path,version] of [["typescript","5.7.3"],["@types/node","26.6.2"],
    [".pnpm/undici-types@8.9.0/node_modules/undici-types","8.9.0"]])
    if (JSON.parse(readFileSync(join("node_modules",path,"package.json"),"utf8")).version!==version)
      throw new Error();
  for (const file of ["src","test","scripts/ci.ts","corpus/technology-typescript-web","package.json","tsconfig.json","tsconfig.test.json",
    "datasets/architecture-benchmark-v1.json","datasets/architecture-original-v1.json","datasets/synthetic-pattern-v1.json"])
    cpSync(file,join(root,file),{recursive:true});
  symlinkSync(resolve("node_modules"),join(root,"node_modules"),"dir");
  const run=(args:string[])=>{
    const child=spawnSync(process.execPath,args,{cwd:root,encoding:"utf8",timeout:120000,
      env:{PATH:"/usr/bin:/bin",HOME:root,TMPDIR:root},maxBuffer:4*1024*1024});
    if (child.status!==0) {
      console.error(args[0]==="--test" ? "ALERT tests_failed" : "ALERT compiler_failed");
      throw new Error();
    }
    return child.stdout;
  };
  const compiler="node_modules/typescript/lib/tsc.js";
  run([compiler,"--noEmit","--strict","--skipLibCheck","--target","es2022","--module","nodenext","scripts/ci.ts"]);
  run([compiler,"--noEmit"]);
  run([compiler,"-p","tsconfig.json"]);
  run([compiler,"-p","tsconfig.test.json"]);
  const tests=readdirSync(join(root,".test-dist")).filter(name=>name.endsWith(".test.js")).sort();
  const output=run(["--test","--test-reporter=tap",...tests.map(name=>join(".test-dist",name))]);
  const passed=Number(output.match(/^# pass (\d+)$/m)?.[1]);
  if (!(passed>=116) || !/^# skipped 0$/m.test(output) || !/^# todo 0$/m.test(output)) throw new Error();
  console.log(JSON.stringify({node:process.version,passed,build:"clean",release:"blocked"}));
} catch {
  console.error("ALERT local_ci_failed");
  process.exitCode=1;
} finally { rmSync(root,{recursive:true,force:true}); }
