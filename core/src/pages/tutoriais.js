import ReadingDirectory from "../templates/reading-directory";

export { getStaticProps } from "../lib/getReadingDirectory";

export default function TutorialsPage({ entries, levels }) {
  return <ReadingDirectory entries={entries} levels={levels} tutorials />;
}
