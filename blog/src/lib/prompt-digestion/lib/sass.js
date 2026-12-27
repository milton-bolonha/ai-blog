const fs = require("fs-extra");
const { userVarSass, userSass } = require("../bin/sass");

/**
 * Writes the styles SCSS files in the specified styles folder.
 *
 * @param {string} stylesFolder - The folder where the SCSS files will be written.
 * @returns {Promise<void|null>}
 */
async function writeStylesScss(theme, stylesFolder) {
  if (!stylesFolder) return null;
  const fileVarsScssPath = `${stylesFolder}/user-vars.scss`;
  fs.writeFileSync(fileVarsScssPath, userVarSass(theme));
  const fileScssPath = `${stylesFolder}/user-helpers.scss`;

  return fs.writeFileSync(fileScssPath, userSass(theme));
}
module.exports = writeStylesScss;
