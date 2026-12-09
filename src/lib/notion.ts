import { Client, isFullBlock, isFullPage } from "@notionhq/client";
import type {
  BlockObjectResponse,
  PageObjectResponse,
  RichTextItemResponse,
} from "@notionhq/client";

export interface NotionPost {
  slug: string;
  title: string;
  description: string;
  pubDate: Date;
  html: string;
}

const apiVersion = "2025-09-03";
let notionPostsPromise: Promise<NotionPost[]> | undefined;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" ||
      url.protocol === "http:" ||
      url.protocol === "mailto:"
    ) {
      return escapeHtml(value);
    }
  } catch {
    return undefined;
  }
}

function renderRichText(items: RichTextItemResponse[]): string {
  return items
    .map((item) => {
      let text = escapeHtml(item.plain_text);
      if (item.annotations.code) text = `<code>${text}</code>`;
      if (item.annotations.bold) text = `<strong>${text}</strong>`;
      if (item.annotations.italic) text = `<em>${text}</em>`;
      if (item.annotations.strikethrough) text = `<s>${text}</s>`;
      if (item.annotations.underline) text = `<u>${text}</u>`;

      const href = item.href ? safeUrl(item.href) : undefined;
      return href ? `<a href="${href}">${text}</a>` : text;
    })
    .join("");
}

function textProperty(
  page: PageObjectResponse,
  propertyName: string,
): string {
  const property = page.properties[propertyName];
  if (!property) return "";
  if (property.type === "title")
    return property.title.map((item) => item.plain_text).join("");
  if (property.type === "rich_text")
    return property.rich_text.map((item) => item.plain_text).join("");
  return "";
}

function pageTitle(page: PageObjectResponse): string {
  const namedTitle = textProperty(page, "Title");
  if (namedTitle) return namedTitle;

  const titleProperty = Object.values(page.properties).find(
    (property) => property.type === "title",
  );
  return titleProperty?.type === "title"
    ? titleProperty.title.map((item) => item.plain_text).join("")
    : "";
}

function slugify(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "notion-post";
}

async function getAllBlocks(
  notion: Client,
  blockId: string,
): Promise<BlockObjectResponse[]> {
  const blocks: BlockObjectResponse[] = [];
  let cursor: string | undefined;

  do {
    const response = await notion.blocks.children.list({
      block_id: blockId,
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    });
    blocks.push(...response.results.filter(isFullBlock));
    cursor = response.has_more
      ? response.next_cursor ?? undefined
      : undefined;
    if (response.has_more && !cursor) {
      throw new Error(`Notion returned an incomplete block list for ${blockId}.`);
    }
  } while (cursor);

  return blocks;
}

async function renderBlocks(
  notion: Client,
  blocks: BlockObjectResponse[],
): Promise<string> {
  const html: string[] = [];

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (
      block.type === "bulleted_list_item" ||
      block.type === "numbered_list_item"
    ) {
      const listType = block.type;
      const items: string[] = [];
      while (blocks[index]?.type === listType) {
        const item = blocks[index];
        if (item.type !== listType) break;
        const content = renderRichText(
          item.type === "bulleted_list_item"
            ? item.bulleted_list_item.rich_text
            : item.numbered_list_item.rich_text,
        );
        const children = item.has_children
          ? await renderBlocks(notion, await getAllBlocks(notion, item.id))
          : "";
        items.push(`<li>${content}${children}</li>`);
        index += 1;
      }
      index -= 1;
      const tag = listType === "bulleted_list_item" ? "ul" : "ol";
      html.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    let content = "";
    switch (block.type) {
      case "paragraph":
        content = `<p>${renderRichText(block.paragraph.rich_text)}</p>`;
        break;
      case "heading_1":
        content = `<h2>${renderRichText(block.heading_1.rich_text)}</h2>`;
        break;
      case "heading_2":
        content = `<h3>${renderRichText(block.heading_2.rich_text)}</h3>`;
        break;
      case "heading_3":
        content = `<h4>${renderRichText(block.heading_3.rich_text)}</h4>`;
        break;
      case "heading_4":
        content = `<h5>${renderRichText(block.heading_4.rich_text)}</h5>`;
        break;
      case "quote":
        content = `<blockquote>${renderRichText(block.quote.rich_text)}</blockquote>`;
        break;
      case "code":
        content = `<pre><code>${escapeHtml(block.code.rich_text.map((item) => item.plain_text).join(""))}</code></pre>`;
        break;
      case "callout":
        content = `<aside>${renderRichText(block.callout.rich_text)}</aside>`;
        break;
      case "divider":
        content = "<hr>";
        break;
      case "image": {
        const source =
          block.image.type === "external"
            ? block.image.external.url
            : block.image.file.url;
        const url = safeUrl(source);
        if (url) {
          const caption = renderRichText(block.image.caption);
          content = `<figure><img src="${url}" alt="${escapeHtml(caption)}">${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`;
        }
        break;
      }
      case "bookmark": {
        const url = safeUrl(block.bookmark.url);
        if (url) {
          content = `<p><a href="${url}">${renderRichText(block.bookmark.caption) || url}</a></p>`;
        }
        break;
      }
      case "embed": {
        const url = safeUrl(block.embed.url);
        if (url) content = `<p><a href="${url}">${url}</a></p>`;
        break;
      }
      default:
        break;
    }

    if (block.has_children) {
      content += await renderBlocks(notion, await getAllBlocks(notion, block.id));
    }
    if (content) html.push(content);
  }

  return html.join("\n");
}

async function loadNotionPosts(): Promise<NotionPost[]> {
  const token = process.env.NOTION_TOKEN;
  const dataSourceId = process.env.NOTION_DATA_SOURCE_ID;

  if (!token && !dataSourceId) {
    console.warn(
      "Notion blog sync is disabled; set NOTION_TOKEN and NOTION_DATA_SOURCE_ID to import Notion posts.",
    );
    return [];
  }
  if (!token || !dataSourceId) {
    throw new Error(
      "Set both NOTION_TOKEN and NOTION_DATA_SOURCE_ID to enable Notion blog sync.",
    );
  }

  const notion = new Client({ auth: token, notionVersion: apiVersion });
  const pages: PageObjectResponse[] = [];
  let cursor: string | undefined;

  do {
    const response = await notion.dataSources.query({
      data_source_id: dataSourceId,
      page_size: 100,
      filter: { property: "Published", checkbox: { equals: true } },
      sorts: [{ property: "Publish date", direction: "descending" }],
      ...(cursor ? { start_cursor: cursor } : {}),
    });
    pages.push(...response.results.filter(isFullPage));
    cursor = response.has_more
      ? response.next_cursor ?? undefined
      : undefined;
    if (response.has_more && !cursor) {
      throw new Error("Notion returned an incomplete blog post list.");
    }
  } while (cursor);

  const posts = await Promise.all(
    pages.map(async (page): Promise<NotionPost> => {
      const title = pageTitle(page);
      const publishedDateProperty = page.properties["Publish date"];
      const publishedDate =
        publishedDateProperty?.type === "date"
          ? publishedDateProperty.date?.start
          : undefined;
      if (!title || !publishedDate) {
        throw new Error(
          `Notion post ${page.id} needs a title and a Publish date.`,
        );
      }

      const date = new Date(publishedDate);
      if (Number.isNaN(date.valueOf())) {
        throw new Error(`Notion post "${title}" has an invalid Publish date.`);
      }

      const customSlug = textProperty(page, "Slug");
      const description =
        textProperty(page, "Description") || `A post by Dhruvil Sangani: ${title}`;

      return {
        slug: slugify(customSlug || title),
        title,
        description,
        pubDate: date,
        html: await renderBlocks(notion, await getAllBlocks(notion, page.id)),
      };
    }),
  );

  const slugs = new Set<string>();
  for (const post of posts) {
    if (slugs.has(post.slug)) {
      throw new Error(`Multiple published Notion posts use the slug "${post.slug}".`);
    }
    slugs.add(post.slug);
  }

  return posts;
}

export function getNotionPosts(): Promise<NotionPost[]> {
  notionPostsPromise ??= loadNotionPosts();
  return notionPostsPromise;
}
