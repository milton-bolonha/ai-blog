import posts from "@/content/cache/postsDatas.json";
import { buildReadingTrail, LEVELS } from "./reading-trail.cjs";

function getEntries() {
  return buildReadingTrail(posts).map(({ slug, title, level, tutorial }, index) => ({
    slug, title, level, tutorial, position: index + 1,
  }));
}

export function getStaticProps() {
  return { props: { entries: getEntries(), levels: LEVELS } };
}

