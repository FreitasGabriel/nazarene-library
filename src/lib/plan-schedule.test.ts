import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSchedule, isDay, summarize, today } from "./plan-schedule";

const MON_WED_FRI = [1, 3, 5];
const studies = (items: ReturnType<typeof buildSchedule>) => items.filter((i) => i.kind === "ESTUDO").map((i) => i.date);
const reviews = (items: ReturnType<typeof buildSchedule>) => items.filter((i) => i.kind === "REVISAO").map((i) => i.date);

// 2026-12-07 é uma segunda-feira.
test("meta diária: enche os dias escolhidos e revisa no último dia de cada semana", () => {
  const items = buildSchedule({ total: 7, weekdays: MON_WED_FRI, start: "2026-12-07", pace: { perDay: 2 } });
  assert.deepEqual(studies(items), ["2026-12-07", "2026-12-07", "2026-12-09", "2026-12-09", "2026-12-11", "2026-12-11", "2026-12-14"]);
  assert.deepEqual(reviews(items), ["2026-12-11", "2026-12-14"]);
  assert.deepEqual(summarize(items), { days: 4, maxPerDay: 2, end: "2026-12-14" });
});

test("começa no próximo dia de estudo quando hoje não é um deles", () => {
  const items = buildSchedule({ total: 1, weekdays: [6], start: "2026-12-07", pace: { perDay: 1 } });
  assert.deepEqual(studies(items), ["2026-12-12"]);
});

test("data final: espalha por igual sem passar da data", () => {
  const items = buildSchedule({ total: 79, weekdays: MON_WED_FRI, start: "2026-12-07", pace: { until: "2027-01-31" } });
  const { maxPerDay, end } = summarize(items);
  assert.equal(studies(items).length, 79);
  assert.equal(maxPerDay, 4); // 79 estudos em 24 dias
  assert.ok(end! <= "2027-01-31");
});

test("data final com mais dias do que estudos: no máximo um por dia", () => {
  const items = buildSchedule({ total: 3, weekdays: [0, 1, 2, 3, 4, 5, 6], start: "2026-12-07", pace: { until: "2026-12-31" } });
  assert.equal(summarize(items).maxPerDay, 1);
});

test("sem dias disponíveis, não há cronograma", () => {
  assert.deepEqual(buildSchedule({ total: 3, weekdays: [0], start: "2026-12-07", pace: { until: "2026-12-12" } }), []);
  assert.deepEqual(buildSchedule({ total: 3, weekdays: [], start: "2026-12-07", pace: { perDay: 1 } }), []);
  assert.deepEqual(buildSchedule({ total: 0, weekdays: [1], start: "2026-12-07", pace: { perDay: 1 } }), []);
});

test("hoje segue o horário de Brasília", () => {
  assert.equal(today(new Date("2026-12-08T02:30:00Z")), "2026-12-07");
  assert.equal(today(new Date("2026-12-08T03:30:00Z")), "2026-12-08");
});

test("isDay recusa datas que não existem", () => {
  assert.equal(isDay("2026-02-28"), true);
  assert.equal(isDay("2026-02-31"), false);
  assert.equal(isDay("amanhã"), false);
});
