export async function loadStory(slug, signal) {
  const response = await fetch("/blog/amp/" + encodeURIComponent(slug) + ".stories.json", {
    signal, mode: "same-origin", credentials: "omit", redirect: "error",
  });
  if (!response.ok) throw new Error("Story indisponível");
  const data = await response.json();
  const valid = page => typeof page?.title === "string" && typeof page.text === "string" && typeof page.alt === "string" &&
    typeof page.image === "string" && /^(?:\/(?![\\/])|https:\/\/)/i.test(page.image);
  if (data?.slug !== slug || typeof data.category !== "string" ||
      !Array.isArray(data.pages) || !data.pages.length || !data.pages.every(valid)) {
    throw new Error("Story inválido");
  }
  return data;
}
