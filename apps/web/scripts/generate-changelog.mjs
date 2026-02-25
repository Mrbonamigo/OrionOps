import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function sh(cmd) {
  return execSync(cmd, { encoding: "utf8" }).trim();
}

// 1) Get tags sorted by version (fallback: git default order)
const rawTags = sh("git tag --list 'v*'").split("\n").filter(Boolean);

// 2) For each tag, get tag date (annotated tags) or commit date (lightweight tags)
function tagDate(tag) {
  try {
    // annotated tag date
    return sh(`git log -1 --format=%as ${tag}`);
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

const entries = rawTags
  .map((t) => ({
    version: t,
    date: tagDate(t),
    title: "Release",
    items: [],
  }))
  // naive sort: v0.10.0 > v0.2.0 etc.
  .sort((a, b) =>
    a.version.localeCompare(b.version, undefined, { numeric: true }),
  )
  .reverse();

// 3) Write output (you can merge with manual notes later)
const out = path.join(
  process.cwd(),
  "apps/web/src/lib/changelog.generated.json",
);
fs.writeFileSync(out, JSON.stringify(entries, null, 2));
console.log(`Generated: ${out} (${entries.length} entries)`);
