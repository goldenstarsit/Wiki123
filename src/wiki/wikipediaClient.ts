import type {
  WikipediaArticle,
  WikipediaArticleLink,
} from "./types";

const WIKIPEDIA_API_URL =
  "https://en.wikipedia.org/w/api.php";

const WIKIPEDIA_USER_AGENT =
  "Wiki123/0.1 (https://github.com/goldenstarsit/Wiki123)";

interface WikipediaApiPage {
  readonly pageid: number;
  readonly title: string;
  readonly extract?: string;
  readonly links?: readonly {
    readonly title: string;
    readonly ns: number;
  }[];
}

interface WikipediaApiResponse {
  readonly query?: {
    readonly pages?: Record<
      string,
      WikipediaApiPage
    >;
  };

  readonly continue?: {
    readonly plcontinue?: string;
    readonly continue?: string;
  };
}

export async function fetchWikipediaArticle(
  title: string,
): Promise<WikipediaArticle> {
  const url = new URL(WIKIPEDIA_API_URL);

  url.searchParams.set("action", "query");
  url.searchParams.set("format", "json");
  url.searchParams.set("formatversion", "2");
  url.searchParams.set("prop", "extracts|links");
  url.searchParams.set("explaintext", "1");
  url.searchParams.set("plnamespace", "0");
  url.searchParams.set("pllimit", "max");
  url.searchParams.set("redirects", "1");
  url.searchParams.set("titles", title);

  const response = await fetchWikipediaResponse(
    url,
  );

  const data =
    (await response.json()) as WikipediaApiResponse;

  const pages = data.query?.pages;

  if (!pages) {
    throw new Error(
      "Wikipedia API returned no pages",
    );
  }

  const page = Object.values(pages)[0];

  if (!page || !page.pageid) {
    throw new Error(
      "Wikipedia article not found: " + title,
    );
  }

  const links: WikipediaArticleLink[] = [];

  addLinks(links, page.links);

  let continuation = data.continue;

  while (
    continuation?.plcontinue &&
    continuation.continue
  ) {
    url.searchParams.set(
      "plcontinue",
      continuation.plcontinue,
    );

    url.searchParams.set(
      "continue",
      continuation.continue,
    );

    const nextResponse =
      await fetchWikipediaResponse(url);

    const nextData =
      (await nextResponse.json()) as WikipediaApiResponse;

    const nextPages =
      nextData.query?.pages;

    const nextPage =
      nextPages
        ? Object.values(nextPages)[0]
        : undefined;

    addLinks(links, nextPage?.links);

    continuation = nextData.continue;
  }

  return {
    pageId: page.pageid,
    title: page.title,
    extract: page.extract ?? "",
    url:
      "https://en.wikipedia.org/wiki/" +
      encodeURIComponent(
        page.title.replaceAll(" ", "_"),
      ),
    links,
  };
}

async function fetchWikipediaResponse(
  url: URL,
): Promise<Response> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": WIKIPEDIA_USER_AGENT,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      "Wikipedia API request failed: " +
        response.status +
        " " +
        response.statusText,
    );
  }

  return response;
}

function addLinks(
  target: WikipediaArticleLink[],
  links:
    | readonly {
        readonly title: string;
        readonly ns: number;
      }[]
    | undefined,
): void {
  if (!links) {
    return;
  }

  for (const link of links) {
    target.push({
      title: link.title,
    });
  }
}
