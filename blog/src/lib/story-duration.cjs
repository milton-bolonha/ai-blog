// One second to take in the illustration, then about three words per second.
// Both the AMP generator and the blog reader use whole seconds.
function storyDurationMs({ title, text }, upNext) {
  const words = [title, text, upNext].filter(Boolean).join(" ").match(/\S+/gu)?.length ?? 0;
  const seconds = 1 + Math.ceil(words / 3);
  return Math.max(6, Math.min(15, seconds)) * 1000;
}

module.exports = { storyDurationMs };
