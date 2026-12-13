import { CookingSession } from "../src/cooking/session";

import { valid } from "../src/sim/world";
import { trial, trials } from "../src/cooking/classroom";
for (const [index, variant] of trials.entries()) {
  const c = trial(index);
  if (valid(c)) throw Error(valid(c)!);
  const s = new CookingSession(c, [], 1, "sandbox");
  function act(id: string) {
    s.select(id);
    for (let i = 0; i < 1000 && s.player.queue.length; i++) s.tick();
  }
  const outputs = [];
  for (let i = 0; i < 6; i++) {
    for (const id of ["s0", "s8", "s1", "s8", "s2", "s8", "s8", "s10"]) act(id);
    while (s.slots.s10[0]?.state === "baking" && !s.done) s.tick();
    for (const id of ["s10", "s11", "s12"]) act(id);
    if (s.report().completed !== i + 1)
      throw Error("incomplete " + s.player.note);
    outputs.push(+s.time.toFixed(3));
  }
  const r = s.report();
  console.log(
    variant,
    outputs,
    r.playerDistance,
    r.averageTime,
    360 / s.time,
    r.ovenUtilization,
    r.incorrect,
    r.burned,
    r.failed,
    s.received,
  );
}
