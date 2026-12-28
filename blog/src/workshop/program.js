// Só o índice recebe os resumos de todas as aulas. Cada aula carrega apenas seu próprio conteúdo.
export function syllabus(lessons) {
  return lessons.map(({ slug, title, summary }) => ({ slug, title, summary }));
}

export function lessonPaths(lessons) {
  return { paths: lessons.map(({ slug }) => ({ params: { aula: slug } })), fallback: false };
}

export function lessonProps(lessons, slug) {
  const index = lessons.findIndex(item => item.slug === slug);
  if (index < 0) return { notFound: true };
  const program = lessons.map(({ slug, title }) => ({ slug, title }));
  return { props: { lesson: lessons[index], index, program } };
}

export function lessonHref(course, lesson) {
  return `/${course.slug}/${lesson.slug}/`;
}
