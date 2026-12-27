const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeMarkup(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => entities[character]);
}

function webUrl(value, base) {
  try {
    const url = new URL(value, base);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

module.exports = { escapeMarkup, webUrl };
