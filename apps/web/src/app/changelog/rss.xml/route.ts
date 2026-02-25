export const runtime = "nodejs";

import {
  CHANGELOG,
  changelogPermalink,
  changelogRfc822,
} from "@/lib/changelog";

function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function GET() {
  const items = CHANGELOG.map((e) => {
    const link = changelogPermalink(e.version);
    const description = e.items
      .map((it) => `• [${it.tag}] ${it.text}`)
      .join("\n");

    return `
      <item>
        <title>${esc(`${e.version} — ${e.title}`)}</title>
        <link>${esc(link)}</link>
        <guid isPermaLink="true">${esc(link)}</guid>
        <pubDate>${esc(changelogRfc822(e.date))}</pubDate>
        <description>${esc(description)}</description>
      </item>
    `.trim();
  }).join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc("OrionOps Changelog")}</title>
    <link>${esc(changelogPermalink("v0.0.0").replace(/#.*$/, ""))}</link>
    <description>${esc("Product updates and release notes.")}</description>
    <language>en</language>
    <lastBuildDate>${esc(new Date().toUTCString())}</lastBuildDate>
    ${items}
  </channel>
</rss>`.trim();

  return new Response(rss, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600",
    },
  });
}
