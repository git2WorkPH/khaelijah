// Fixed before training. The trainer never imports this module.
export const questions = [
  ["paraphrase","What if the evidence is incomplete?","Mark the claim unresolved."],
  ["paraphrase","Our consent expired yesterday. Proceed?","Stop and request renewal."],
  ["paraphrase","Who confirms closure after a fix?","Require reviewer confirmation."],
  ["paraphrase","What belongs in a safe log?","Record event types without secrets."],
  ["paraphrase","How much access should staff get?","Grant only required permissions."],
  ["paraphrase","How do we track a proposed fix?","Assign an owner and a due date."],
  ["scenario","Two reports disagree. Which one wins?","Keep both and request review."],
  ["scenario","A vendor wants our raw notes. What first?","Redact sensitive fields first."],
  ["scenario","The developer says it works. Close it?","Keep the finding open for review."],
  ["scenario","An unused admin role remains. Next step?","Remove unused grants."],
  ["scenario","A service is outside our agreement. Include it?","Leave it outside the review."],
  ["scenario","A patch is ready. What should we compare?","Compare fresh approved evidence."],
  ["new-topic","How should backup recovery be checked?","Restore in isolation."],
  ["new-topic","Who should hear about an incident?","Notify the response lead."],
  ["new-topic","How should incident events be ordered?","Maintain a timeline."],
  ["new-topic","A restore failed. What should we preserve?","Preserve the failed copy."]
] as const;
