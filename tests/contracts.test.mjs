import test from "node:test";
import assert from "node:assert/strict";
import { contracts } from "../src/contracts/content.ts";
import { replay, validCampaign } from "../src/contracts/engine.ts";
import { fresh, decode } from "../src/model.ts";
import { ratings } from "../src/scoring.ts";
const action = (kind, value = "") => ({ kind, value });
const fixtures = [
  [
    action("edit", "127.0.0.1 localhost\n192.0.2.18 status.ops.test"),
    action("command", "curl -I http://status.ops.test/"),
  ],
  [
    action("read", "/mail/change.txt"),
    action("read", "/proc-snapshot/ps.txt"),
    ...[
      "mkdir evidence",
      "cp /var/log/collector.log evidence",
      "chmod 640 evidence/collector.log",
    ].map((v) => action("command", v)),
  ],
  [
    action("edit", '{"export":["auditor"],"summary":["staff","auditor"]}'),
    action("matrix"),
  ],
];
for (const [i, c] of contracts.entries())
  test(c.title, () => {
    assert.equal(c.hints.length, 5);
    assert.match(c.reference, /^https:/);
    const close = [
      action("read", c.evidence),
      action("reason", String(c.answer)),
      action("check"),
    ];
    assert.equal(replay(c, close).done, false);
    const actions = [...fixtures[i], ...close];
    const p = { ...fresh(), campaign: { [c.id]: actions } };
    assert.deepEqual(decode(JSON.stringify(p)), p);
    assert.equal(replay(c, actions).done, true);
    assert.equal(ratings(p).xp, 50);
    assert.equal(ratings(p).ovr, 0);
    assert.deepEqual(ratings(p).values, ratings(fresh()).values);
    assert.deepEqual(replay(c, [...actions, ...actions]), replay(c, actions));
    assert.equal(replay(c, [...fixtures[i], ...close.slice(1)]).done, false);
  });
test("DNS fallback preserves localhost and requires a fresh service check", () => {
  const c = contracts[0],
    actions = [
      action("edit", "127.0.0.1 localhost"),
      fixtures[0][1],
      action("read", c.evidence),
      action("reason", "0"),
    ];
  assert.equal(replay(c, [...actions, action("check")]).done, true);
  assert.equal(
    replay(c, [...actions, action("edit", ""), action("check")]).done,
    false,
  );
});
test("Archive rejects unknown actions and malformed payloads", () => {
  assert.equal(validCampaign({ relay: [action("exec")] }), false);
  assert.equal(validCampaign({ relay: [null] }), false);
});
test("Косметическая покупка и повторная экипировка не меняют оценки", async () => {
  const { equip, balance } = await import("../src/contracts/rewards.ts");
  const c = contracts[0],
    actions = [
      ...fixtures[0],
      action("read", c.evidence),
      action("reason", "0"),
      action("check"),
    ];
  const p = { ...fresh(), campaign: { relay: actions } };
  assert.throws(() => equip({}, undefined, "cobalt"));
  const decor = equip(p.campaign, undefined, "cobalt");
  assert.equal(balance(p.campaign, decor), 0);
  assert.deepEqual(equip(p.campaign, decor, "cobalt"), decor);
  assert.deepEqual(ratings({ ...p, decor }), ratings(p));
  assert.deepEqual(decode(JSON.stringify({ ...p, decor })).decor, decor);
});
test("Только контроль на новых данных подтверждает практику, один раз на навык", () => {
  for (const [i, c] of contracts.entries()) {
    const close = [
      ...fixtures[i],
      action("read", c.evidence),
      action("reason", String(c.answer)),
      action("check"),
    ];
    const transfer = action(
      "transfer",
      c.transfer.fields.map(([, answer]) => answer).join("\n"),
    );
    const profile = (actions) => ({
      ...fresh(),
      campaign: { [c.id]: actions },
    });
    assert.equal(ratings(profile([transfer])).metrics.practice.done, 0);
    assert.equal(
      ratings(profile([...close, action("transfer", "?")])).metrics.practice
        .done,
      0,
    );
    const p = profile([...close, transfer, transfer]);
    assert.equal(ratings(p).metrics.practice.done, 1);
    assert.equal(
      ratings({ ...p, labBadges: [c.assessment] }).metrics.practice.done,
      1,
    );
  }
});
test("Повторная отправка контроля и сброс из устаревшей вкладки сохраняют зачёт", async () => {
  const { recordAction, restartOpenContract } = await import(
    "../src/contracts/progress.ts"
  );
  const c = contracts[0],
    actions = [
      ...fixtures[0],
      action("read", c.evidence),
      action("reason", "0"),
      action("check"),
      action("transfer", "198.51.100.27\nTCP"),
    ];
  const p = actions.reduce((p, a) => recordAction(p, c.id, a), fresh());
  assert.equal(p.activity.length, 1);
  assert.equal(recordAction(p, c.id, actions.at(-1)), p);
  assert.equal(restartOpenContract(p, c.id), p);
  assert.deepEqual(decode(JSON.stringify(p)), p);
});

test("Чужой альбом · две записи одного участника, исправление и проверка без двойного зачёта", async () => {
  const { recordAlbum } = await import("../src/contracts/progress.ts");
  const { checkRule } = await import("../src/contracts/album.ts");
  let p = fresh();
  const send = (kind, sample) => {
    p = recordAlbum(p, { kind, sample });
  };
  const fix = (rule) => {
    p = recordAlbum(p, { kind: "fix", rule });
  };
  send("read", "10");
  send("read", "00");
  send("mark", "10");
  fix("owner");
  assert.equal(p.album.finding, undefined);
  assert.throws(() =>
    decode(
      JSON.stringify({
        ...p,
        album: { ...p.album, finding: "10", rule: "owner" },
      }),
    ),
  );
  send("read", "11");
  send("mark", "10");
  for (const rule of ["signed", "first", "closed"]) {
    fix(rule);
    assert.equal(ratings(p).xp, 0);
    assert.equal(ratings(p).metrics.practice.done, 0);
    assert.ok(checkRule(rule).some((row) => !row.passed));
  }
  fix("owner");
  fix("owner");
  assert.equal(ratings(p).xp, 50);
  assert.equal(p.activity.length, 1);
  assert.equal(ratings(p).metrics.practice.done, 1);
  assert.equal(
    ratings({ ...p, labBadges: ["lab-access-policy"] }).metrics.practice.done,
    1,
  );
  assert.deepEqual(decode(JSON.stringify(p)), p);
});
