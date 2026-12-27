const storageKey = "arte-final:leituras:v1";
const isSlug = slug => typeof slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
const empty = { read: new Set(), temporary: false };

function readSlugs(value) {
  try {
    const data = JSON.parse(value);
    if (Array.isArray(data)) return new Set(data.filter(isSlug));
  } catch { /* Ignore an incomplete or older local format. */ }
  return new Set();
}

// Keep one snapshot per tab. Nothing gets written until the reader clicks.
function createReadingProgress(browser) {
  const listeners = new Set();
  let current = empty;

  function update(read, temporary) {
    current = { read, temporary };
    listeners.forEach(notify => notify());
  }

  function refresh() {
    if (current.temporary) return;
    try {
      const read = readSlugs(browser.localStorage.getItem(storageKey));
      update(read, false);
    } catch {
      update(current.read, true);
    }
  }

  function onStorage(event) {
    if (event.key === storageKey || event.key === null) refresh();
  }

  function subscribe(notify) {
    if (!listeners.size) {
      refresh();
      browser.addEventListener("storage", onStorage);
      browser.addEventListener("pageshow", refresh);
    }
    listeners.add(notify);
    return () => {
      listeners.delete(notify);
      if (!listeners.size) {
        browser.removeEventListener("storage", onStorage);
        browser.removeEventListener("pageshow", refresh);
      }
    };
  }

  function toggle(slug) {
    if (!isSlug(slug)) return;
    const read = new Set(current.read);
    if (read.has(slug)) read.delete(slug);
    else read.add(slug);
    if (!current.temporary) {
      try {
        if (read.size) browser.localStorage.setItem(storageKey, JSON.stringify([...read]));
        else browser.localStorage.removeItem(storageKey);
      } catch {
        update(read, true);
        return;
      }
    }
    update(read, current.temporary);
  }

  return { subscribe, snapshot: () => current, serverSnapshot: () => empty, toggle };
}

module.exports = { createReadingProgress, storageKey };
