import Lesson from "../../../workshop/Lesson";
import course from "../../../workshop/cover.json";
import lessons from "../../../workshop/capa-dura.json";
import CoverSimulator from "../../../workshop/CoverSimulator";
import { lessonPaths, lessonProps } from "../../../workshop/program";

export function getStaticPaths() {
  return lessonPaths(lessons);
}

export function getStaticProps({ params }) {
  return lessonProps(lessons, params.aula);
}

export default function HardcoverLesson(props) {
  return (
    <Lesson key={props.lesson.slug} course={course} {...props}>
      {props.lesson.slug === "gabarito-e-viradas" && <CoverSimulator />}
    </Lesson>
  );
}
