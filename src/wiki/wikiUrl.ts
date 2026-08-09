const WIKIPEDIA_BASE_URL =
  "https://en.wikipedia.org/wiki/";

const WIKIPEDIA_HOST =
  "en.wikipedia.org";

export function getWikipediaArticleUrl(
  title: string,
): string {
  return (
    WIKIPEDIA_BASE_URL +
    encodeURIComponent(
      title.trim().replaceAll(" ", "_"),
    )
  );
}

export function isEnglishWikipediaUrl(
  value: string,
): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      url.hostname === WIKIPEDIA_HOST &&
      url.pathname.startsWith("/wiki/")
    );
  } catch {
    return false;
  }
}
