const WIKIPEDIA_BASE_URL =
  "https://en.wikipedia.org/wiki/";

export function getWikipediaArticleUrl(
  title: string,
): string {
  return (
    WIKIPEDIA_BASE_URL +
    encodeURIComponent(
      title.replaceAll(" ", "_"),
    )
  );
}

