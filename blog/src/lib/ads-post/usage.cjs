const fs = require("node:fs");
const path = require("node:path");
const { DateTime } = require("luxon");
const { check, root } = require("./settings.cjs");

const outputs = path.join(root, ".build", "ads");

function ledger(base = outputs) {
  const folder = path.join(base, "usage");
  function receipts() {
    if (!fs.existsSync(folder)) return [];
    return fs.readdirSync(folder).filter(name => name.endsWith(".json")).map(name => {
      const entry = JSON.parse(fs.readFileSync(path.join(folder, name), "utf8"));
      check(/^[a-zA-Z0-9-]{1,90}$/.test(entry.id) && /^\d{4}-\d\d-\d\d$/.test(entry.day),
        "Reserva inválida. Confira a pasta de uso.");
      return entry;
    });
  }
  function checkAvailable(id, config, now, charged = true) {
    check(/^[a-zA-Z0-9-]{1,90}$/.test(id), "Identificador de rodada inválido.");
    const day = DateTime.fromJSDate(now, { zone: config.timezone }).toISODate();
    const previous = receipts();
    check(!previous.some(entry => entry.id === id), "Rodada já processada.");
    if (charged) {
      const month = previous.filter(r => r.charged && r.day.startsWith(day.slice(0, 7)));
      check(month.length < config.maxMonthly && month.filter(r => r.day === day).length < config.maxDaily,
        'Limite de rodadas de IA atingido. Para consultar sem IA, use npm run ads:post -- --search "tema" --sem-ia.');
    }
    return day;
  }
  function reserve(id, config, now, charged = true) {
    fs.mkdirSync(folder, { recursive: true });
    const lock = path.join(base, ".reserve");
    check(!fs.existsSync(lock), "Já existe uma reserva em andamento.");
    fs.mkdirSync(lock);
    try {
      const day = checkAvailable(id, config, now, charged);
      fs.writeFileSync(path.join(folder, id + ".json"), JSON.stringify({ id, day, charged }), { flag: "wx" });
    } finally {
      fs.rmdirSync(lock);
    }
  }
  return { receipts, reserve, checkAvailable };
}

module.exports = { outputs, ledger };
