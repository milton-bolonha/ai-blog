const { createJsonAllMDFiles } = require("./src/lib/sync-lib");

createJsonAllMDFiles().catch((error) => {
  console.error("[MD to JSON]", error.message);
  process.exitCode = 1;
});
