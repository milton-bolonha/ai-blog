const test = require("node:test");
const assert = require("node:assert/strict");
const { setImmediate: flushPromises } = require("node:timers/promises");
const { mountAdUnit } = require("../src/lib/adsense-runtime.cjs");

function browser(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const scripts = [];
  const queue = [];
  const observers = new Map();
  const doc = {
    defaultView: {
      setTimeout, clearTimeout, adsbygoogle: queue,
      MutationObserver: class {
        constructor(callback) { this.callback = callback; }
        observe(target, options) {
          this.target = target;
          observers.set(target, { callback: this.callback, filter: options.attributeFilter });
        }
        disconnect() { observers.delete(this.target); }
      },
    },
    head: { append(script) { scripts.push(script); } },
    createElement() { return { dataset: {}, style: {}, remove() { this.removed = true; } }; },
  };
  function mount() {
    const host = {
      ownerDocument: doc,
      append(unit) { this.unit = unit; },
      replaceChildren() { this.unit = null; },
    };
    const statuses = [];
    const unmount = mountAdUnit(host, "ca-pub-1122334455667788", "9876543210", status => statuses.push(status));
    return { host, statuses, unmount };
  }
  function notify(unit, attribute, value) {
    if (attribute === "data-ad-status") unit.dataset.adStatus = value;
    const observer = observers.get(unit);
    if (observer?.filter.includes(attribute)) observer.callback();
  }
  return { mount, scripts, queue, notify, doc };
}

test("somente preenchimento confirmado revela o anúncio; um no-fill posterior o remove", async t => {
  const page = browser(t);
  const first = page.mount();
  const second = page.mount();
  assert.equal(page.scripts.length, 1);
  page.scripts[0].onload();
  await flushPromises();
  assert.equal(page.queue.length, 2);
  const unit = first.host.unit;
  assert.equal(unit.dataset.adSlot, "9876543210");
  page.notify(unit, "data-adsbygoogle-status", "done");
  assert.deepEqual(first.statuses, []);
  page.notify(unit, "data-ad-status", "filled");
  page.notify(second.host.unit, "data-ad-status", "unfilled");
  t.mock.timers.tick(10000);
  assert.deepEqual(first.statuses, ["filled"]);
  assert.deepEqual(second.statuses, ["failed"]);
  assert.equal(second.host.unit, null);
  page.notify(unit, "data-ad-status", "unfill-optimized");
  page.notify(unit, "data-ad-status", "filled");
  assert.deepEqual(first.statuses, ["filled", "failed"]);
  assert.equal(first.host.unit, null);
});

test("trocar de rota antes da carga cancela a unidade antiga e reaproveita o SDK", async t => {
  const page = browser(t);
  const previous = page.mount();
  previous.unmount();
  const current = page.mount();
  assert.equal(page.scripts.length, 1);
  page.scripts[0].onload();
  await flushPromises();
  assert.equal(page.queue.length, 1);
  assert.equal(previous.host.unit, null);
  assert.deepEqual(previous.statuses, []);
  page.notify(current.host.unit, "data-ad-status", "filled");
  assert.deepEqual(current.statuses, ["filled"]);
});

for (const failure of ["erro de rede", "SDK sem resposta", "SDK inválido", "exceção no push", "unidade sem resposta"]) {
  test(failure + " descarta o anúncio", async t => {
    const page = browser(t);
    const { host, statuses } = page.mount();
    const script = page.scripts[0];
    if (failure === "erro de rede") {
      script.onerror();
    } else if (failure === "SDK sem resposta") {
      t.mock.timers.tick(10000);
    } else {
      if (failure === "SDK inválido") page.doc.defaultView.adsbygoogle = {};
      if (failure === "exceção no push") page.queue.push = () => { throw new Error("push"); };
      script.onload();
      await flushPromises();
      if (failure === "unidade sem resposta") t.mock.timers.tick(10000);
    }
    await flushPromises();
    assert.deepEqual(statuses, ["failed"]);
    assert.equal(host.unit, null);
    if (failure.startsWith("SDK") || failure === "erro de rede") assert.equal(script.removed, true);
  });
}
