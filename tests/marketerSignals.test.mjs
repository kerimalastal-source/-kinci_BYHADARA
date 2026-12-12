// Marketers and marketing companies (owner's request 2026-12-12): the hint that a message
// reads like a marketer's, the Telegram line, and migration 0047 (crm_leads.party).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { marketerSignal, partnerLine } from "../.test-build/_lib/marketerSignals.js";
import { newCustomerAlert } from "../.test-build/_lib/whatsapp.js";

test("marketing companies and marketers are recognised", () => {
  // The WhatsApp message that started it (Ali from a marketing company, 12/12/2026).
  assert.equal(marketerSignal("ali bizim evler", "مرحبا معكم علي من *super proje pazarlama* بمشاريع ال Bizimevler 11 & 12 انماط شقق من 2+1 حتى 4+1"), "agency");
  assert.equal(marketerSignal("Tom", "Lndmrk is an international property portal that works like an agency. We'd like to advertise your projects"), "agency");
  assert.equal(marketerSignal("", "Merhaba, ABC Gayrimenkul Danışmanlık olarak projelerinizle ilgileniyoruz"), "agency");
  assert.equal(marketerSignal("", "نحن شركة تسويق عقاري في دبي"), "agency");
  assert.equal(marketerSignal("", "أنا مسوّق عقاري ولدي زبائن من الأردن"), "marketer");
  assert.equal(marketerSignal("", "انا وسيط ومعي عميل يريد شقة في بيوك يالي"), "marketer");
  assert.equal(marketerSignal("", "Hi, I'm a real estate agent based in Doha"), "marketer");
  assert.equal(marketerSignal("", "EMLAKÇI olarak yazıyorum"), "marketer");
});

test("ordinary buyers are not flagged", () => {
  for (const text of [
    "Hello! Can I get more info on this?",
    "مرحباً، أنا مهتم بمشروع بيوك يالي وأرغب بمعرفة المزيد من التفاصيل.",
    "أرسلوا لي تفاصيل الفيلا والسعر",
    "Is the villa eligible for citizenship? What is the management fee?",
    "Merhaba, 3+1 daire fiyatı nedir?",
    "عندي ميزانية 400 ألف دولار، شو المتاح؟",
    ""
  ]) {
    assert.equal(marketerSignal(text), null, text);
  }
  assert.equal(partnerLine("Hello! Can I get more info on this?"), "");
});

test("the WhatsApp alert for a new contact says when it reads like a marketing company", () => {
  const m = { waId: "905461414618", name: "ali bizim evler", text: "معكم علي من super proje pazarlama", at: Date.parse("2026-12-12T11:37:00Z"), messageId: "x" };
  assert.match(newCustomerAlert(m, "HW-F606F4"), /شركة تسويق عقاري/);
  assert.doesNotMatch(newCustomerAlert({ ...m, name: "Ahmad", text: "مرحبا، بدي تفاصيل الفيلا" }, "HW-000001"), /🏷️/);
});

test("0047 adds crm_leads.party with customer as the default and a fixed set of values", async () => {
  const MIGRATIONS = new URL("../supabase/migrations/", import.meta.url);
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create function auth.uid() returns uuid language sql as 'select null::uuid';
    create table public.listings (id int);
    create function public.is_admin() returns boolean language sql as $$ select true $$;`);
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql") && f.slice(0, 4) >= "0002" && f.slice(0, 4) <= "0010").sort()) {
    await db.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
  }
  const sql = readFileSync(new URL("0047_crm_party.sql", MIGRATIONS), "utf8");
  assert.match(sql, /^[\x00-\x7F]*$/, "0047 is ASCII only");
  await db.exec(`insert into public.crm_leads (keys, name) values (array['p:555000111'], 'Old row')`);
  await db.exec(sql);
  await db.exec(sql); // runs twice without error
  const { rows } = await db.query(`select party from public.crm_leads`);
  assert.equal(rows[0].party, "customer");
  await db.exec(`update public.crm_leads set party = 'agency'`);
  await assert.rejects(db.exec(`update public.crm_leads set party = 'friend'`));
});
