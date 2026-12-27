const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

// Shared by both server-only Next documents. Keep Fontsource's original
// unicode ranges, weights and swap policy, including the extended alphabet.
const fonts = new Map();
const families = {
  blog: ["tenor-sans", "federo", "inter"],
  "landing-page": ["inter", "geologica", "federo", "tenor-sans"],
};
const styles = new Map();
const licenses = new Map();
for (const family of new Set(Object.values(families).flat())) {
  const stylesheet = ["federo", "tenor-sans"].includes(family)
    ? path.resolve(__dirname, "../../landing-page/assets/type", family, "index.css")
    : require.resolve("@fontsource-variable/" + family + "/index.css", {
    paths: [path.resolve(__dirname, "../../landing-page")],
  });
  licenses.set(family, path.join(path.dirname(stylesheet), "LICENSE"));
  const source = fs.readFileSync(stylesheet, "utf8");
  const result = source.replace(/url\(\.\/files\/([a-z0-9-]+)\.woff2\)/g, (_, name) => {
    const file = path.join(path.dirname(stylesheet), "files", name + ".woff2");
    const digest = createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 16);
    const output = name + "." + digest + ".woff2";
    fonts.set(output, file);
    return "url(/fonts/" + output + ")";
  });
  if (result === source || result.includes("./files/")) throw new Error("Confira o formato de Fontsource em " + family);
  styles.set(family, result.replace(/\/\*[^*]*\*\//g, "").replace(/\s+/g, " ").trim());
}

function publishFonts(publicDir) {
  const directory = path.join(publicDir, "fonts");
  fs.mkdirSync(directory, { recursive: true });
  for (const [name, file] of fonts) fs.copyFileSync(file, path.join(directory, name));
  for (const [family, file] of licenses) fs.copyFileSync(file, path.join(directory, family + "-license.txt"));
}

function fontEnvironment(workspace, dev = false) {
  const prefix = dev && workspace === "blog" ? "/blog/fonts/" : "/fonts/";
  const [primary] = families[workspace];
  const latin = [...fonts.keys()].find(name => name.startsWith(primary + "-latin-") && !name.includes("-ext-"));
  if (!latin) throw new Error("Fonte principal ausente em " + workspace);
  return {
    PORTAL_FONT_CSS: families[workspace].map(family => styles.get(family)).join("").replaceAll("url(/fonts/", "url(" + prefix),
    PORTAL_PRIMARY_FONT: prefix + latin,
  };
}

module.exports = { publishFonts, fontEnvironment };
