// Only the landing's home unit uses this loader. Keep its SDK across page revisits.
const pendingScripts = new WeakMap();
const timeoutMs = 10000;

function loadScript(doc, client) {
  if (pendingScripts.has(doc)) return pendingScripts.get(doc);
  const win = doc.defaultView;
  const pending = new Promise((resolve, reject) => {
    const script = doc.createElement("script");
    const timer = win.setTimeout(fail, timeoutMs);
    function finish() {
      win.clearTimeout(timer);
      script.onload = script.onerror = null;
    }
    function fail() {
      finish();
      script.remove();
      reject(new Error("AdSense unavailable"));
    }
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + client;
    script.onerror = fail;
    script.onload = () => {
      if (typeof win.adsbygoogle?.push !== "function") return fail();
      finish();
      resolve(win.adsbygoogle);
    };
    doc.head.append(script);
  });
  pendingScripts.set(doc, pending);
  return pending;
}

export function mountAdUnit(host, client, slot, setStatus) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const timer = win.setTimeout(fail, timeoutMs);
  let observer;
  let active = true;
  function cleanup() {
    active = false;
    win.clearTimeout(timer);
    observer?.disconnect();
    host.replaceChildren();
  }
  function fail() {
    if (!active) return;
    cleanup();
    setStatus("failed");
  }
  loadScript(doc, client).then(queue => {
    if (!active) return;
    const unit = doc.createElement("ins");
    unit.className = "adsbygoogle";
    unit.style.display = "block";
    Object.assign(unit.dataset, { adClient: client, adSlot: slot, adFormat: "auto", fullWidthResponsive: "true" });
    host.append(unit);
    observer = new win.MutationObserver(() => {
      const status = unit.dataset.adStatus;
      if (status === "filled") {
        win.clearTimeout(timer);
        setStatus("filled");
      } else if (status === "unfilled" || status === "unfill-optimized") fail();
    });
    observer.observe(unit, { attributes: true, attributeFilter: ["data-ad-status"] });
    queue.push({});
  }).catch(fail);
  return cleanup;
}
