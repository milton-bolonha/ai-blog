import Lesson from "../../workshop/Lesson";
import course from "../../workshop/pdf.json";
import lessons from "../../workshop/lessons.json";
import { lessonPaths, lessonProps } from "../../workshop/program";

export function getStaticPaths() {
  return lessonPaths(lessons);
}

export function getStaticProps({ params }) {
  return lessonProps(lessons, params.aula);
}

export default function PdfLesson(props) {
  return <Lesson key={props.lesson.slug} course={course} {...props} />;
}
