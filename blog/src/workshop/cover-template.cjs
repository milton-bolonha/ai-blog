// Medidas em décimos de milímetro mantêm as cotas exatas ao somar as faixas.
const fields = [
  ["width", "Largura da placa", 1],
  ["height", "Altura da placa", 1],
  ["spine", "Lombada", 0.1],
  ["hinge", "Cada charneira", 0.1],
  ["turn", "Virada por lado", 0.1],
  ["bleed", "Sangria extra por lado", 0],
];

const exampleA = { width: "160", height: "236", spine: "20", hinge: "11", turn: "18", bleed: "0" };
const exampleB = { ...exampleA, hinge: "5", turn: "20", bleed: "3" };

function validMeasurement(value, min) {
  return /^\d{1,4}([.,]\d)?$/.test(value) && Number(value.replace(",", ".")) >= min;
}

function coverTemplate(values) {
  if (!fields.every(([key, , min]) => validMeasurement(values[key], min))) return null;
  const { width, height, spine, hinge, turn, bleed } = Object.fromEntries(fields.map(([key]) =>
    [key, Math.round(Number(values[key].replace(",", ".")) * 10)]));
  const edge = turn + bleed;
  const board = width * 2 + hinge * 2 + spine;
  const total = board + 2 * edge;
  const size = (w, h) => [w / 10, h / 10];
  return {
    base: size(board, height),
    wrap: size(board + 2 * turn, height + 2 * turn),
    file: size(total, height + 2 * edge),
    x: [edge, edge + width, edge + width + hinge, total - edge - width - hinge, total - edge - width, total - edge].map(x => x / 10),
    y: [edge / 10, (height + edge) / 10],
    fractions: [bleed, turn, width, hinge, spine, hinge, width, turn, bleed].map(n => n + "fr").join(" "),
  };
}

module.exports = { fields, exampleA, exampleB, validMeasurement, coverTemplate };
