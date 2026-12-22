import assert from "node:assert/strict";
import esbuild from "esbuild";
import path from "node:path";

async function loadTsModule(entry) {
  const res = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
    alias: { "@": path.join(process.cwd(), "src") },
  });
  const encoded = Buffer.from(res.outputFiles[0].text).toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
}

const seedMod = await loadTsModule("src/modules/e-office/data/mockSeedData.ts");
const db = seedMod.createInitialMockDb();

// 1. Seed counts
assert.ok(db.daks.length >= 20, "daks should have >= 20 records");
assert.ok(db.nothis.length >= 20, "nothis should have >= 20 records");
assert.ok(db.potros.length >= 20, "potros should have >= 20 records");
assert.ok(db.uoNotes.length >= 20, "uoNotes should have >= 20 records");
assert.ok(db.meetings.length >= 20, "meetings should have >= 20 records");
assert.ok(db.actionPoints.length >= 20, "actionPoints should have >= 20 records");
assert.ok(db.archives.length >= 20, "archives should have >= 20 records");
assert.ok(db.destructions.length >= 20, "destructions should have >= 20 records");
assert.ok(db.delegations.length >= 20, "delegations should have >= 20 records");
assert.ok(db.auditLogs.length >= 20, "auditLogs should have >= 20 records");

// 2. Super Admin exists with post-super
assert.ok(
  db.postHolders.some((p) => p.role === "SUPER_ADMIN" && p.postId === "post-super"),
  "SUPER_ADMIN post holder must exist",
);

// 3. Configurable retention defaults exist
assert.ok(db.retentionYears, "retentionYears config must exist");
assert.equal(db.retentionYears.CLASS_A, null, "CLASS_A retention must be Permanent (null)");

// 4. Referential integrity: Dak <-> Nothi
const nothiMap = new Map(db.nothis.map((n) => [n.id, n]));
const dakMap = new Map(db.daks.map((d) => [d.id, d]));
for (const d of db.daks) {
  if (d.linkedNothiId) {
    const n = nothiMap.get(d.linkedNothiId);
    assert.ok(n, `Dak ${d.id} points to missing Nothi ${d.linkedNothiId}`);
    assert.ok(n.linkedDakIds.includes(d.id), `Nothi ${n.id} missing backlink to ${d.id}`);
  }
}
for (const n of db.nothis) {
  for (const did of n.linkedDakIds) {
    assert.equal(dakMap.get(did)?.linkedNothiId, n.id, `Dak ${did} backlink mismatch`);
  }
}

// 5. Referential integrity: Nothi <-> Potro
const potroMap = new Map(db.potros.map((p) => [p.id, p]));
for (const p of db.potros) {
  const n = nothiMap.get(p.nothiId);
  assert.ok(n, `Potro ${p.id} points to missing Nothi ${p.nothiId}`);
  assert.ok(n.potroIds.includes(p.id), `Nothi ${n.id} missing potroId ${p.id}`);
}
for (const n of db.nothis) {
  for (const pid of n.potroIds) {
    assert.equal(potroMap.get(pid)?.nothiId, n.id, `Potro ${pid} backlink mismatch`);
  }
}

// 6. No contradictory APPROVED note on any AWAITING_APPROVAL Nothi
for (const n of db.nothis.filter((x) => x.status === "AWAITING_APPROVAL")) {
  assert.ok(
    !n.notes.some((nt) => nt.decision === "APPROVED" || nt.decision === "REJECTED"),
    `AWAITING_APPROVAL Nothi ${n.id} should not already carry a final APPROVED/REJECTED note`,
  );
}

// 7. Appendix-30 decisions populated
const decisions = db.nothis.flatMap((n) =>
  n.notes.filter((nt) => nt.decision === "APPROVED" || nt.decision === "REJECTED"),
);
assert.ok(decisions.length >= 15, `Expected >= 15 Appendix-30 decisions, got ${decisions.length}`);

// 8. Citizen Daks have tracking numbers and contact numbers for 2FA lookup
for (const d of db.daks.filter((x) => x.category === "CITIZEN")) {
  assert.ok(d.trackingNo?.startsWith("TRK-"), `Citizen Dak ${d.id} missing TRK-* trackingNo`);
  assert.ok((d.senderContact || "").replace(/\D/g, "").length >= 4, `Citizen Dak ${d.id} missing senderContact`);
}

// 9. Unified delegation helper enforces scope & date window
const delMod = await loadTsModule("src/modules/e-office/utils/delegation.ts");
const sampleDels = [
  {
    id: "t-1",
    type: "DELEGATION",
    fromPostId: "post-js",
    toUserId: "u-so",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    scope: "VIEW_AND_NOTE",
    reason: "View only test",
    active: true,
  },
  {
    id: "t-2",
    type: "ADDITIONAL_CHARGE",
    fromPostId: "post-admin",
    toUserId: "u-so",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    scope: "FULL",
    reason: "Full charge test",
    active: true,
  },
  {
    id: "t-3",
    type: "DELEGATION",
    fromPostId: "post-aud",
    toUserId: "u-so",
    startDate: "2026-10-01",
    endDate: "2026-10-15",
    scope: "FULL",
    reason: "Expired test",
    active: true,
  },
];
assert.deepEqual(
  delMod.getActiveDelegatedPostIds(sampleDels, "u-so", "ANY", "2026-12-22"),
  ["post-js", "post-admin"],
  "Expired delegation must be excluded from ANY",
);
assert.deepEqual(
  delMod.getActiveDelegatedPostIds(sampleDels, "u-so", "APPROVE", "2026-12-22"),
  ["post-admin"],
  "APPROVE must strictly require FULL scope",
);

// 10. Approval chains exist, are valid (no duplicates, >=1 approver), and resolve properly
assert.ok(Array.isArray(db.approvalChains) && db.approvalChains.length >= 2, "approvalChains must be seeded");
for (const chain of db.approvalChains) {
  assert.ok(chain.steps.some((s) => s.canApprove), `Chain ${chain.id} missing approver step`);
  const postIds = chain.steps.map((s) => s.postId);
  assert.equal(new Set(postIds).size, postIds.length, `Chain ${chain.id} has duplicate postIds`);
}
const urgentChain = delMod.resolveApprovalChain(db.approvalChains, "NOTHI", "URGENT");
assert.equal(urgentChain?.id, "chain-fast", "URGENT Nothi should resolve to chain-fast");
const nextStep = delMod.getNextChainStep(urgentChain.steps, "post-so-1");
assert.equal(nextStep?.postId, "post-js", "Next step after post-so-1 should be post-js");
assert.equal(delMod.getApproverChainStep(urgentChain.steps)?.postId, "post-js", "Approver should be post-js");

// 11. Sealed Daks exist and have valid security flags
assert.ok(db.daks.some((d) => d.isSealed), "Seed should contain sealed Dak samples");

console.log(`ALL CORE TESTS PASSED (11/11 checks, ${decisions.length} Appendix-30 decisions, 0 integrity errors)`);
