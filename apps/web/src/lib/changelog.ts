export type ChangelogTag = "New" | "Improved" | "Fix";

export type ChangelogItem = {
  tag: ChangelogTag;
  text: string;
};

export type ChangelogEntry = {
  version: string; // e.g. "v0.2.0"
  date: string; // YYYY-MM-DD
  title: string;
  tag?: ChangelogTag;
  items: ChangelogItem[];
};

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "v0.2.0",
    date: "2026-02-25",
    title: "Security & identity foundations",
    tag: "New",
    items: [
      { tag: "New", text: "Added Register page for email/password accounts." },
      { tag: "Improved", text: "Deterministic 2FA login challenge routing." },
      {
        tag: "New",
        text: "Security settings: enable 2FA (TOTP + backup codes) and disable with password re-auth.",
      },
      {
        tag: "Fix",
        text: "Polished auth UX states and error handling across flows.",
      },
    ],
  },
  {
    version: "v0.1.0",
    date: "2026-02-21",
    title: "SyncBoard UI baseline",
    tag: "Improved",
    items: [
      {
        tag: "New",
        text: "Initialized shadcn/ui and premium dark styling baseline.",
      },
      { tag: "New", text: "Created core routes: /, /login, /app." },
      { tag: "Improved", text: "Dashboard empty/ready state scaffolding." },
    ],
  },
];

export function changelogSlugFromVersion(version: string): string {
  return version.toLowerCase().replaceAll(".", "-");
}

export function changelogPermalink(version: string): string {
  return `${SITE_URL}/changelog#${changelogSlugFromVersion(version)}`;
}

export function changelogRfc822(dateYmd: string): string {
  const d = new Date(`${dateYmd}T00:00:00Z`);
  return d.toUTCString();
}

export function changelogIso(dateYmd: string): string {
  return new Date(`${dateYmd}T00:00:00Z`).toISOString();
}
