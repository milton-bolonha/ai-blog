import React from "react";

function onSectionClick(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.currentTarget;
  const section = document.getElementById(link.getAttribute("href").slice(1));
  if (!section) return;
  link.closest("details")?.removeAttribute("open");
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
  if (window.location.hash === "#tutorial") {
    event.preventDefault();
    section.scrollIntoView();
  }
}

const TOC = ({ tocs }) => {
  return (
    <ol>
      {tocs.map(toc => (
        <li key={toc.id}>
          <a href={`#${toc.id}`} onClick={onSectionClick}>{toc.textContent}</a>
        </li>
      ))}
    </ol>
  );
};
export default TOC;
