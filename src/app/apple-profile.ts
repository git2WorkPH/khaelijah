import { enableAccelerate } from "../model/trainable/accelerate.js";
import { setup } from "../training/prose-state.js";
import { library } from "../training/books.js";
import { train,DEFAULT_TRAINING } from "../training/trainer.js";
import { checkpointHash } from "../training/checkpoint.js";
import { Matrix,matmul } from "../model/trainable/operations.js";

const data=library();
const matrix=(m:number,n:number)=>new Matrix(m,n,Array.from({length:m*n},(_,i)=>Math.sin(i)));
function sample() {
  const k=matmul(matrix(7,13),matrix(13,11));
  return [k.output,...k.backward(matrix(7,11))].flatMap(m=>[...m.data]);
}
async function measure(width:number,backend:string) {
  const s=setup(data,width);
  const run=(maxSteps:number)=>train(s.model,s.training,s.optimizer,{...DEFAULT_TRAINING,maxSteps});
  await run(1);
  const start=performance.now();
  const result=await run(5);
  const ms=performance.now()-start;
  if(result.completedSteps!==5) throw new Error("Incomplete profile");
  console.log(JSON.stringify({backend,width,stepsPerSecond:5000/ms,peakMiB:process.resourceUsage().maxRSS/1024,
    params:s.model.parameters().reduce((n,p)=>n+p.values.length,0),identity:s.identity}));
  return result.metrics.map(m=>m.loss);
}
const baseline=sample();
const scalar=await measure(48,"typescript");
await enableAccelerate();
const native=sample();
const fast=await measure(48,"accelerate");
const error=Math.max(...baseline.map((x,i)=>Math.abs(x-native[i]!)),...scalar.map((x,i)=>Math.abs(x-fast[i]!)));
if(!(error<1e-8)) throw new Error("Native parity failed");
console.log(JSON.stringify({maxAbsoluteError:error,corpus:checkpointHash(data.train)}));
await measure(192,"accelerate");
