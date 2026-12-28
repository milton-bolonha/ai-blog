import Image from "next/image";
import Link from "next/link";
import { resources } from "@/content/trilha-arte-final.json";
import book from "@/content/public/brandimages/caderno-de-familia.svg";
import Workshop from "../../workshop/Workshop";
import CoverSimulator from "../../workshop/CoverSimulator";
import course from "../../workshop/cover.json";
import lessons from "../../workshop/capa-dura.json";
import styles from "../../workshop/Workshop.module.scss";

export default function HardcoverWorkshop() {
  return (
    <Workshop course={course} lessons={lessons} resource={resources.livro}
      artwork={<Image src={book} className={styles.book} alt="" unoptimized />}
      tools={{ "gabarito-e-viradas": <CoverSimulator /> }}>
      <Link href="/workshop/" prefetch={false}>Workshop de PDF</Link>
    </Workshop>
  );
}
