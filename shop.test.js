import test from "node:test";
import assert from "node:assert/strict";
import { buildShop } from "./shop.js";
import { server } from "./server.js";
const shop = buildShop();
test("follow up and reset", async () => {
  const a = await shop({ query: "наушники до 8 000 ₽" });
  assert.deepEqual(a.ids, ["dot", "nova"]);
  const b = await shop({ query: "С шумоподавлением", filters: a.filters });
  assert.deepEqual(b.ids, ["nova"]);
  assert.equal(
    (await shop({ query: "сначала", filters: b.filters })).ids.length,
    6,
  );
});
test("budget is inclusive and never relaxed", async () => {
  assert.deepEqual((await shop({ query: "колонки до 3990" })).ids, ["bass"]);
  assert.deepEqual((await shop({ query: "колонки до 3,5 тыс" })).ids, []);
  assert.deepEqual((await shop({ query: "до 0" })).ids, []);
});
test("held-out use cases", async () => {
  for (const [query, type] of [
    ["Для пикника летом", "Колонки"],
    ["Хочу для утренних пробежек", "Вкладыши"],
    ["Смотрю фильмы по ночам", "Наушники"],
  ]) {
    assert.equal((await shop({ query })).filters.type, type);
  }
});
test("ranking and clarification", async () => {
  assert.equal(
    (await shop({ query: "что дольше держит заряд?" })).ids[0],
    "orbit",
  );
  assert.equal((await shop({ query: "хочу подешевле" })).ids[0], "bass");
  assert.match((await shop({ query: "привет" })).message, /Уточните/);
});
test("stub model cannot override price or invent products", async () => {
  const ask = buildShop({
    generate: async () => ({
      object: {
        filters: { type: "Колонки", max: 100000 },
        known: true,
        ids: ["bad"],
        message: "free",
      },
    }),
  });
  const r = await ask({ query: "до 4000" });
  assert.deepEqual(r.ids, ["bass"]);
  assert.match(r.message, /Bass Go/);
});
test("invalid input rejected", async () => {
  await assert.rejects(shop({ query: " " }));
  await assert.rejects(shop({ query: "A".repeat(301) }));
  await assert.rejects(shop({ query: "B", filters: { max: -5 } }));
});
test("HTTP contract", async (t) => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port;
  assert.equal((await fetch(url + "/shop.js")).status, 404);
  const ask = (body) =>
    fetch(url + "/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
  assert.equal((await ask("{")).status, 400);
  assert.equal((await ask("x".repeat(5000))).status, 413);
});
test("Mastra Agent uses structured output with a local model double", async () => {
  const { makeAgent } = await import("./shop.js");
  const { createMockModel } = await import("@mastra/core/test-utils/llm-mock");
  const model = createMockModel({
    version: "v2",
    objectGenerationMode: "json",
    mockText: {
      known: true,
      filters: { type: "Вкладыши", max: 9000, anc: null, sort: "default" },
    },
  });
  const r = await buildShop(makeAgent(model))({
    query: "Компактная модель до 9000",
  });
  assert.deepEqual(r.ids, ["dot"]);
});
