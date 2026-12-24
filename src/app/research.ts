import { profile } from "../training/research.js";

if (process.argv.length!==2) process.exitCode=1;
else console.log(JSON.stringify(profile(),null,2));
