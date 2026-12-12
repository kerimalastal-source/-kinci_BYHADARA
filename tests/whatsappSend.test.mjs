// Replying on WhatsApp from a customer's record (api/_lib/whatsappSend.ts): only within 24 hours
// of the customer's last own message, from the company number, then written to the log.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSendInput, sendPhoneId, sendWhatsAppReply, TEAM_PREFIX } from "../.test-build/_lib/whatsappSend.js";

const LEAD = "4754ce53-1111-4222-8333-944455556666";
const NOW = Date.parse("2026-12-12T21:00:00Z");
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function setup({ lastAt = "2026-12-12T10:00:00Z", phone = "+966 50 123 4567", meta = json({ messages: [{ id: "wamid.X" }] }), lead = true } = {}) {
  const rests = [];
  const graph = [];
  const rest = async (path, init) => {
    rests.push({ path, init });
    if (path.startsWith("crm_leads")) return { status: 200, data: lead ? [{ id: LEAD, phone }] : [] };
    if (path.startsWith("crm_activities?")) return { status: 200, data: lastAt ? [{ happened_at: lastAt }] : [] };
    if (path === "crm_activities") return { status: 201, data: null };
    return { status: 404, data: null };
  };
  const fetch = async (url, init) => {
    graph.push({ url, body: JSON.parse(init.body), auth: init.headers.Authorization });
    return meta;
  };
  return { rests, graph, deps: { fetch, token: "TOKEN", phoneId: "1485629084626808", rest, now: NOW } };
}

test("input: a lead id and 1..1000 characters", () => {
  assert.deepEqual(parseSendInput({ leadId: LEAD, text: "  مرحبا  " }), { leadId: LEAD, text: "مرحبا" });
  assert.equal(parseSendInput({ leadId: "x", text: "hi" }), null);
  assert.equal(parseSendInput({ leadId: LEAD, text: "   " }), null);
  assert.equal(parseSendInput({ leadId: LEAD, text: "a".repeat(1001) }), null);
  assert.equal(parseSendInput({ leadId: LEAD, text: "hi", phone: "+90 532" }).phone, "90532");
});

test("the sending number: explicit, else the first connected one", () => {
  assert.equal(sendPhoneId({ WHATSAPP_SEND_PHONE_ID: "9", WHATSAPP_PHONE_NUMBER_ID: "1,2" }), "9");
  assert.equal(sendPhoneId({ WHATSAPP_PHONE_NUMBER_ID: " 1485629084626808 ,1508086515711129" }), "1485629084626808");
  assert.equal(sendPhoneId({}), "");
});

test("within 24 hours: sent from the company number to the customer, then logged as the team", async () => {
  const s = setup();
  const r = await sendWhatsAppReply({ leadId: LEAD, text: "أهلاً بك" }, s.deps);
  assert.equal(r.ok, true);
  assert.equal(r.logged, true);
  assert.equal(s.graph.length, 1);
  assert.match(s.graph[0].url, /\/1485629084626808\/messages$/);
  assert.equal(s.graph[0].auth, "Bearer TOKEN");
  assert.deepEqual(s.graph[0].body.to, "966501234567");
  assert.equal(s.graph[0].body.text.body, "أهلاً بك");
  const insert = s.rests.find((x) => x.path === "crm_activities");
  assert.equal(insert.init.body.body, `${TEAM_PREFIX}أهلاً بك`);
  assert.equal(insert.init.body.from_team, true);
  assert.equal(insert.init.body.kind, "whatsapp");
  // The window is read from the customer's own messages only.
  assert.match(s.rests[1].path, /created_by=is\.null&from_team=is\.false/);
});

test("after 24 hours, or with no WhatsApp message from them: nothing is sent", async () => {
  for (const lastAt of ["2026-12-11T20:59:00Z", ""]) {
    const s = setup({ lastAt });
    const r = await sendWhatsAppReply({ leadId: LEAD, text: "hi" }, s.deps);
    assert.equal(r.ok, false);
    assert.equal(r.error, "window");
    assert.equal(s.graph.length, 0);
  }
});

test("unknown customer or no number: nothing is sent", async () => {
  let s = setup({ lead: false });
  assert.equal((await sendWhatsAppReply({ leadId: LEAD, text: "hi" }, s.deps)).error, "lead");
  s = setup({ phone: "" });
  assert.equal((await sendWhatsAppReply({ leadId: LEAD, text: "hi" }, s.deps)).error, "phone");
  assert.equal(s.graph.length, 0);
  // The page's number is used when the pipeline row has none.
  s = setup({ phone: "" });
  assert.equal((await sendWhatsAppReply({ leadId: LEAD, text: "hi", phone: "905321112233" }, s.deps)).ok, true);
});

test("Meta refuses: the reason comes back and nothing is logged", async () => {
  const s = setup({ meta: json({ error: { code: 131047, message: "Re-engagement message", error_data: { details: "More than 24 hours" } } }, 400) });
  const r = await sendWhatsAppReply({ leadId: LEAD, text: "hi" }, s.deps);
  assert.equal(r.ok, false);
  assert.equal(r.error, "meta");
  assert.match(r.detail, /131047 More than 24 hours/);
  assert.equal(s.rests.some((x) => x.path === "crm_activities"), false);
});
