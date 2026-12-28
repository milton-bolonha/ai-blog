import Image from "next/image";
import Link from "next/link";
import { resources } from "@/content/trilha-arte-final.json";
import book from "@/content/public/brandimages/caderno-de-familia.svg";
import Workshop from "../../workshop/Workshop";
import { syllabus } from "../../workshop/program";
import course from "../../workshop/cover.json";
import lessons from "../../workshop/capa-dura.json";
import styles from "../../workshop/Workshop.module.scss";

export function getStaticProps() {
  return { props: { program: syllabus(lessons) } };
}

export default function HardcoverWorkshop({ program }) {
  return (
    <Workshop course={course} lessons={program} resource={resources.livro}
      artwork={<Image src={book} className={styles.book} alt="" unoptimized />}>
      <Link href="/workshop/" prefetch={false}>Workshop de PDF</Link>
    </Workshop>
  );
}
