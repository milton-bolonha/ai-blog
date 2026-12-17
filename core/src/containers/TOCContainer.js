import React from "react";
import TOC from "@/components/TOC";

const TOCContainer = ({ tocs, display }) => {
  if (!tocs?.length) return null;
  const links = <TOC tocs={tocs} />;
  return (
    <nav aria-label="Sumário do artigo" className={`article-toc ${display}-only`}>
      {display === "mobile" ? (
        <details>
          <summary>Sumário do artigo</summary>
          {links}
        </details>
      ) : (
        <>
          <h2>Sumário do artigo</h2>
          {links}
        </>
      )}
    </nav>
  );
};
export default TOCContainer;
