import test from "node:test";
import assert from "node:assert/strict";
import { contracts } from "../src/contracts/content.ts";
import { replay, validCampaign } from "../src/contracts/engine.ts";
import { fresh, decode } from "../src/model.ts";
import { ratings } from "../src/scoring.ts";
const action=(kind,value="")=>({kind,value});
const fixtures=[
  [action("edit","127.0.0.1 localhost\n192.0.2.18 status.ops.test"),action("command","curl -I http://status.ops.test/")],
  [action("read","/mail/change.txt"),action("read","/proc-snapshot/ps.txt"),...["mkdir evidence","cp /var/log/collector.log evidence","chmod 640 evidence/collector.log"].map(v=>action("command",v))],
  [action("edit",'{"export":["auditor"],"summary":["staff","auditor"]}'),action("matrix")]
];
for(const [i,c] of contracts.entries()) test(c.title,()=>{
  assert.equal(c.hints.length,5);
  assert.match(c.reference,/^https:/);
  const close=[action("read",c.evidence),action("reason",String(c.answer)),action("check")];
  assert.equal(replay(c,close).done,false);
  const actions=[...fixtures[i],...close];
  const p={...fresh(),campaign:{[c.id]:actions}};
  assert.deepEqual(decode(JSON.stringify(p)),p);
  assert.equal(replay(c,actions).done,true);
  assert.equal(ratings(p).xp,50);
  assert.deepEqual(replay(c,[...actions,...actions]),replay(c,actions));
  assert.equal(replay(c,[...fixtures[i],...close.slice(1)]).done,false);
});
test("DNS fallback preserves localhost and requires a fresh service check",()=>{
  const c=contracts[0],actions=[action("edit","127.0.0.1 localhost"),fixtures[0][1],action("read",c.evidence),action("reason","0")];
  assert.equal(replay(c,[...actions,action("check")]).done,true);
  assert.equal(replay(c,[...actions,action("edit",""),action("check")]).done,false);
});
test("Archive rejects unknown actions and malformed payloads",()=>{
  assert.equal(validCampaign({relay:[action("exec")]}),false);
  assert.equal(validCampaign({relay:[null]}),false);
});
