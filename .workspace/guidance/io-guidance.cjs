const fs = require("node:fs");
const path = require("node:path");

const source = path.resolve(__dirname, "../../docs/guidance.md");
function normalize(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
function readGuide(command = "listar", query = "") {
  const sections = fs.readFileSync(source, "utf8").replace(/\r/g, "").split(/<a id="/).slice(1).map(part => {
    const [id, text] = part.split('"></a>\n');
    return { id, text, label: id + " · " + text.split("\n")[0].slice(3) };
  });
  if (command === "ler") {
    const match = sections.find(item => item.id === query);
    if (!match) throw new Error("Seção desconhecida. Use listar para consultar os nomes.");
    return match.text.trim();
  }
  if (!["listar","buscar"].includes(command)) throw new Error("Use listar, buscar ou ler.");
  return sections.filter(item=>command==="listar" || normalize(item.text).includes(normalize(query)))
    .map(item=>item.label).join("\n") || "Nenhuma seção encontrada.";
}

if(require.main===module){
  try { console.log(readGuide(process.argv[2], process.argv.slice(3).join(" "))); }
  catch(error){console.error(error.message); process.exitCode=1;}
}
module.exports={readGuide};
