import ReadingDirectory from "../templates/reading-directory";
import questions from "@/content/settings/blog-faq.json";
import { editorialFaq } from "../lib/editorial-faq.cjs";
import EditorialFaq from "../components/EditorialFaq";

export { getStaticProps } from "../lib/getReadingDirectory";
const faq = editorialFaq(questions);

export default function TrailPage(props) {
  return (
    <ReadingDirectory {...props} faq={faq}>
      <EditorialFaq items={faq} />
    </ReadingDirectory>
  );
}
