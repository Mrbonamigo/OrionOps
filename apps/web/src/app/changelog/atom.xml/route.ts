export const runtime = "nodejs";

import { CHANGELOG, changelogPermalink, changelogIso } from "@/lib/changelog";

function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function GET() {
  const updated = CHANGELOG.length
    ? changelogIso(CHANGELOG[0].date)
    : new Date().toISOString();

  const entriesXml = CHANGELOG.map((e) => {
    const link = changelogPermalink(e.version);

    const contentItems = e.items
      .map((it) => `<li>[${esc(it.tag)}] ${esc(it.text)}</li>`)
      .join("");

    return `
      <entry>
        <title>${esc(`${e.version} — ${e.title}`)}</title>
        <id>${esc(link)}</id>
        <link href="${esc(link)}" />
        <updated>${esc(changelogIso(e.date))}</updated>
        <content type="html">${esc(`<ul>${contentItems}</ul>`)}</content>
      </entry>
    `.trim();
  }).join("\n");

  const atom = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc("OrionOps Changelog")}</title>
  <id>${esc(changelogPermalink("v0.0.0").replace(/#.*$/, ""))}</id>
  <link href="${esc(changelogPermalink("v0.0.0").replace(/#.*$/, ""))}" />
  <link href="${esc("/changelog/atom.xml")}" rel="self" />
  <updated>${esc(updated)}</updated>
  ${entriesXml}
</feed>`.trim();

  return new Response(atom, {
    headers: {
      "Content-Type": "application/atom+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600",
    },
  });
}
