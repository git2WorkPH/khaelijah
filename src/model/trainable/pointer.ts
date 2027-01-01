import {Matrix,type Kernel} from "./operations.js";

// Mix the vocabulary softmax and a causal attention head in probability space.
// Duplicate source tokens contribute to the same output class. Return log
// probabilities so the usual cross-entropy and greedy decoder both work.
export function pointer(logits:Matrix,gate:Matrix,attention:Matrix,ids:Int32Array):Kernel{
  const {rows:t,cols:v}=logits;
  if(gate.rows!==t||gate.cols!==1||attention.rows!==t||attention.cols!==t||
    ids.length!==t||ids.some(id=>id<0||id>=v))throw new Error("Invalid pointer shape");
  const output=new Matrix(t,v),p=new Matrix(t,v),copy=new Matrix(t,v);
  const gates=new Float64Array(t);
  for(let i=0;i<t;i++){
    const start=i*v;
    let max=-Infinity,sum=0;
    for(let j=start;j<start+v;j++)max=Math.max(max,logits.data[j]!);
    for(let j=start;j<start+v;j++)sum+=p.data[j]=Math.exp(logits.data[j]!-max);
    for(let k=0;k<=i;k++){
      const j=start+ids[k]!;
      copy.data[j]=copy.data[j]!+attention.data[i*t+k]!;
    }
    const g=gates[i]=1/(1+Math.exp(-gate.data[i]!));
    for(let j=start;j<start+v;j++){
      p.data[j]=p.data[j]!/sum;
      output.data[j]=Math.log((1-g)*p.data[j]!+g*copy.data[j]!+1e-30);
    }
  }
  return {output,backward(upstream){
    const dx=new Matrix(t,v),dg=new Matrix(t,1),da=new Matrix(t,t);
    for(let i=0;i<t;i++){
      const start=i*v,g=gates[i]!;
      let dot=0,d=0;
      for(let j=start;j<start+v;j++){
        const u=upstream.data[j]!/Math.exp(output.data[j]!);
        dx.data[j]=u*(1-g);
        dot+=dx.data[j]!*p.data[j]!;
        d+=u*(copy.data[j]!-p.data[j]!);
      }
      dg.data[i]=d*g*(1-g);
      for(let j=start;j<start+v;j++)dx.data[j]=p.data[j]!*(dx.data[j]!-dot);
      for(let k=0;k<=i;k++){
        const j=start+ids[k]!;
        da.data[i*t+k]=g*upstream.data[j]!/Math.exp(output.data[j]!);
      }
    }
    return [dx,dg,da];
  }};
}
