import type { Matrix } from "./operations.js";

type Multiply=(a:Matrix,b:Matrix,out:Matrix,ta:boolean,tb:boolean)=>void;
export let accelerated:Multiply|undefined;

// Explicit opt-in. Import the experimental API only in the Apple trial process.
export async function enableAccelerate() {
  if(accelerated) return;
  if(process.platform!=="darwin"||process.arch!=="arm64") throw new Error("Requires Apple Silicon");
  const ffi=await import("node:ffi");
  const handle=ffi.dlopen("/System/Library/Frameworks/Accelerate.framework/Accelerate",{
    cblas_dgemm:{arguments:["i32","i32","i32","i32","i32","i32","double","pointer","i32",
      "pointer","i32","double","pointer","i32"],return:"void"}
  });
  accelerated=(a,b,out,ta,tb)=>{
    for(const m of [a,b,out]) {
      if(!Number.isSafeInteger(m.rows)||!Number.isSafeInteger(m.cols)||m.rows<1||m.cols<1||
        !(m.data instanceof Float64Array)||m.rows*m.cols!==m.data.length||m.data.length>10_000_000)
        throw new Error("Invalid native matrix");
    }
    const k=ta?a.rows:a.cols;
    if(out.rows!==(ta?a.cols:a.rows)||out.cols!==(tb?b.rows:b.cols)||k!==(tb?b.cols:b.rows)||
      out.data.buffer===a.data.buffer||out.data.buffer===b.data.buffer) throw new Error("Native shape mismatch");
    handle.functions.cblas_dgemm(101,ta?112:111,tb?112:111,out.rows,out.cols,k,1,
      ffi.getRawPointer(a.data),a.cols,ffi.getRawPointer(b.data),b.cols,0,ffi.getRawPointer(out.data),out.cols);
  };
}
