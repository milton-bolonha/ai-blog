// Mounted only by public pages that have a read-only query. React calls the
// returned cleanup before the next registration, including in Strict Mode.
export function registerPageTool(tool) {
  if (typeof document === "undefined" || typeof AbortController === "undefined") return;

  const controller = new AbortController();
  const { signal } = controller;
  try {
    const context = document.modelContext;
    if (typeof context?.registerTool !== "function") return;

    const registration = context.registerTool({
      ...tool,
      annotations: { readOnlyHint: true },
      async execute(input) {
        signal.throwIfAborted();
        return tool.execute(input);
      },
    }, { signal });
    // Some versions report registration failures asynchronously. The page
    // remains usable even when this experimental capability is unavailable.
    Promise.resolve(registration).catch(() => controller.abort());
  } catch {
    controller.abort();
    return;
  }
  return () => controller.abort();
}
