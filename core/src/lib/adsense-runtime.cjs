const timeoutMs = 10000;
const sdkByDocument = new WeakMap();

// Client-side routes and concurrent units share one SDK request per document.
function loadAdsense(doc, client) {
  if (sdkByDocument.has(doc)) return sdkByDocument.get(doc);
  const win = doc.defaultView;
  const sdk = new Promise((resolve, reject) => {
    const script = doc.createElement("script");
    const timer = win.setTimeout(fail, timeoutMs);
    function finish() {
      win.clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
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
  sdkByDocument.set(doc, sdk);
  return sdk;
}

function mountAdUnit(host, client, slot, setStatus) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  let active = true;
  let observer;
  const timer = win.setTimeout(fail, timeoutMs);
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
  loadAdsense(doc, client).then(queue => {
    if (!active) return;
    const unit = doc.createElement("ins");
    unit.className = "adsbygoogle";
    unit.style.display = "block";
    unit.dataset.adClient = client;
    unit.dataset.adSlot = slot;
    unit.dataset.adFormat = "auto";
    unit.dataset.fullWidthResponsive = "true";
    host.append(unit);
    // data-adsbygoogle-status acknowledges processing; only data-ad-status confirms a creative.
    observer = new win.MutationObserver(() => {
      switch (unit.dataset.adStatus) {
        case "filled":
          win.clearTimeout(timer);
          setStatus("filled");
          break;
        case "unfilled":
        case "unfill-optimized":
          fail();
          break;
      }
    });
    observer.observe(unit, { attributes: true, attributeFilter: ["data-ad-status"] });
    queue.push({});
  }).catch(fail);
  return cleanup;
}

module.exports = { mountAdUnit };
