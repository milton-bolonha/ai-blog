const publicationDateFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeZone: "UTC",
});

function publicationDate(isoDate) {
  // Use the calendar day recorded by the editor, regardless of the reader's time zone.
  const day = typeof isoDate === "string" && isoDate.match(/^\d{4}-\d{2}-\d{2}(?=T|$)/)?.[0];
  if (!day) return null;
  const date = new Date(day + "T00:00:00Z");
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(day)) return null;
  return publicationDateFormat.format(date);
}

export default function PostByline({ author, date, dateModified, timeToRead }) {
  const published = publicationDate(date);
  const revised = publicationDate(dateModified);
  return (
    <>
      {author && (
        <>
          <p><strong>Por {author}</strong></p>
          <hr className="small-row mb0" />
        </>
      )}
      {published && (
        <p>
          <em>
            Publicado em{" "}
            <time className="post-author-date date" dateTime={date}>{published}</time>.
          </em>
        </p>
      )}
      {revised && (
        <p>
          <em>
            Atualizado em{" "}
            <time className="post-author-date date" dateTime={dateModified}>{revised}</time>.
          </em>
        </p>
      )}
      {Number.isFinite(timeToRead) && (
        <p className="post-author-date read-time">
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" style={{ marginRight: 4, verticalAlign: "text-bottom" }}>
            <circle cx="8" cy="8" r="6.5" /><path d="M8 4v4l3 2" />
          </svg>
          {Math.max(1, timeToRead)} min de leitura
        </p>
      )}
    </>
  );
}
