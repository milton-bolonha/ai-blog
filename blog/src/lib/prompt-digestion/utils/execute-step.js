async function executeStep(name, run, args = []) {
  try {
    await run(...args);
  } catch {
    // Provider errors can contain request details, including credentials.
    throw new Error("Editorial step failed: " + name);
  }
  process.stdout.write("✔️ [" + name + "] - success.\n");
}

module.exports = executeStep;
