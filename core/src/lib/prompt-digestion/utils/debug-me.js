// Diagnostic labels are fixed at the call sites. Never log provider payloads or credentials.
module.exports = function debugMe(enabled, stage) {
  if (enabled) console.log(`[editorial] ${stage}`);
};
