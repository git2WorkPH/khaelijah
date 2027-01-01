import {tasks,budget} from "./function-tasks.js";
import {checkpointHash} from "../training/checkpoint.js";

// The operation comes first. The last 96 tokens alone cannot identify the task.
export const longTasks=tasks.map(t=>({...t,prompt:t.prompt+
  " ".repeat(96)}));
export const longDigest=checkpointHash({tasks:longTasks,budget});
