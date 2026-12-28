import Link from "next/link";
import { resources } from "@/content/trilha-arte-final.json";
import Workshop from "../workshop/Workshop";
import lessons from "../workshop/lessons.json";
import course from "../workshop/pdf.json";
import { syllabus } from "../workshop/program";
import styles from "../workshop/Workshop.module.scss";

export function getStaticProps() {
  return { props: { program: syllabus(lessons) } };
}

export default function PdfWorkshop({ program }) {
  const proof = (
    <div className={styles.proof}>
      <small>PROVA DE COR &nbsp; / &nbsp; 01</small>
      <div className={styles.inks}><i /><i /><i /></div>
      <b>Convite</b><span>100 × 150 mm</span>
    </div>
  );
  return (
    <Workshop course={course} lessons={program} artwork={proof} resource={resources.preflight}>
      <Link href="/workshop/capa-dura/" prefetch={false}>Workshop de capa dura</Link>
    </Workshop>
  );
}
