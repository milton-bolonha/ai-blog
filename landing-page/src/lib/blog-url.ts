// On the static site the core is mounted under /blog on the school's domain.
const blogBase = process.env.NODE_ENV === "development" ? "http://localhost:3001/blog" : "/blog";

export function blogUrl(section: "" | "trilha" | "tutoriais" = "") {
  return section ? `${blogBase}/${section}/` : `${blogBase}/`;
}
