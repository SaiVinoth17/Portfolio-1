import { test } from "node:test";
import assert from "node:assert/strict";
import { dimensions, frameBudget, gpuClock } from "../src/quality.ts";

const hardware = { limit: 8192, auto: "high" };
test("DPR, pixel budget and device limits all constrain the output", () => {
  for (const [mode, width] of [["hd",1920],["high",2560],["ultra",3840],["auto",2560]]) {
    assert.equal(dimensions(mode, hardware, 3840, 2160, 1).ratio * 3840, width);
    assert.equal(dimensions(mode, hardware, 1920, 1080, 2).ratio * 1920, width);
  }
  assert.equal(dimensions("ultra", hardware, 1024, 768, 1).ratio, 1);
  assert.equal(dimensions("ultra", {...hardware, limit: 2048}, 4096, 1080, 1).ratio, .5);
  assert.equal(dimensions("auto", hardware, 390, 844, 3).ratio, 2.5);
});

test("scaling requires sustained pressure, recovers slowly, and stays bounded", () => {
  const budget = frameBudget();
  function frames(count, ms, gpu = false) {
    for (let i=0; i<count; i++) budget.sample(ms, gpu);
  }
  frames(30, 32);
  frames(60, 16.67);
  assert.equal(budget.scale, 1);
  frames(60, 17, true);
  assert.equal(budget.scale, .92);
  frames(179, 10, true);
  assert.equal(budget.scale, .92);
  frames(1, 10, true);
  assert.equal(budget.scale, 1);
  frames(600, 40);
  assert.equal(budget.scale, .62);
  budget.reset();
  assert.equal(budget.scale, 1);
});

test("GPU timing is asynchronous and discards disjoint intervals", () => {
  const queries = new Set();
  let disjoint = false, ready = false;
  const gl = {
    getExtension: () => ({}),
    getParameter: () => disjoint,
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
    getQueryParameter: (_, key) => key === 1 ? ready : 12000000,
    createQuery() { const q = {}; queries.add(q); return q; },
    deleteQuery: q => queries.delete(q), beginQuery() {}, endQuery() {},
  };
  const timer = gpuClock(gl);
  for(let i=0;i<10;i++) { assert.equal(timer.begin(),0); timer.end(); }
  assert.equal(queries.size,6);
  ready = true;
  assert.equal(timer.begin(),12);
  timer.end();
  disjoint = true;
  assert.equal(timer.begin(),0);
  timer.end();
  timer.clear();
  assert.equal(queries.size,0);
  assert.equal(gpuClock({getExtension:()=>null}),null);
});

test("4K SSAA doubles desktop resolution within the hardware and UHD budgets", () => {
  const ratio = (device = hardware, w = 1920, h = 1080) =>
    dimensions("ssaa", device, w, h, 1).ratio;
  assert.equal(ratio(), 2);
  assert.equal(ratio(hardware, 2560, 1440), 1.5);
  assert.equal(ratio(hardware, 3840, 2160), 1);
  assert.equal(ratio({...hardware, limit: 1920}), 1);
  assert.equal(ratio({...hardware, limited: true}), 1);
  assert.equal(ratio({...hardware, compact: true}), 1);
  assert.equal(dimensions("auto", {...hardware, auto: "ultra"}, 1920, 1080, 1).ratio, 1);
});
