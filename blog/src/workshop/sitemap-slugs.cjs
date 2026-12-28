// Os dois mapas usam o programa publicado, nunca uma lista de arquivos do export.
const courses = [
  [require("./pdf.json").slug, require("./lessons.json")],
  [require("./cover.json").slug, require("./capa-dura.json")],
];

module.exports = courses.flatMap(([course, lessons]) => [
  course,
  ...lessons.map(({ slug }) => course + "/" + slug),
]);
