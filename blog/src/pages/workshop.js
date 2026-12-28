import Link from "next/link";
import { resources } from "@/content/trilha-arte-final.json";
import Workshop from "../workshop/Workshop";
import lessons from "../workshop/lessons.json";
import styles from "../workshop/Workshop.module.scss";

const course = {
  title: "Fechamento de PDF para impressão",
  summary: "Prepare um convite de livraria, da ordem de produção à prova final. Pratique sangria, resolução, cor, fontes e exportação em PDF/X-4.",
  materials: "Use um editor que exporte PDF para impressão.",
  slug: "workshop",
  storageKey: "escola:workshop:pdf:v1",
};

export default function PdfWorkshop() {
  const proof = (
    <div className={styles.proof}>
      <small>PROVA DE COR &nbsp; / &nbsp; 01</small>
      <div className={styles.inks}><i /><i /><i /></div>
      <b>Convite</b><span>100 × 150 mm</span>
    </div>
  );
  return (
    <Workshop course={course} lessons={lessons} artwork={proof} resource={resources.preflight}>
      <Link href="/workshop/capa-dura/" prefetch={false}>Workshop de capa dura</Link>
    </Workshop>
  );
}
