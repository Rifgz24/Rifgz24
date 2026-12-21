import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const USERNAME = process.env.GITHUB_USER || "Rifgz24";
const ASSETS_DIR = path.resolve("assets");
const README_PATH = path.resolve("README.md");

fs.mkdirSync(ASSETS_DIR, { recursive: true });

function getToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  try {
    return execSync("gh auth token", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

const TOKEN = getToken();
if (!TOKEN) {
  console.error("GITHUB_TOKEN (or logged-in gh CLI) is required to query GitHub GraphQL.");
  process.exit(1);
}

const QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    avatarUrl(size: 160)
    createdAt
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes {
        ... on Repository {
          name
          description
          url
          homepageUrl
          stargazerCount
          pushedAt
          primaryLanguage { name }
        }
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const gqlRes = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${TOKEN}`,
    "Content-Type": "application/json",
    "User-Agent": `${USERNAME}-profile-sync`,
  },
  body: JSON.stringify({ query: QUERY, variables: { login: USERNAME } }),
});

if (!gqlRes.ok) {
  console.error(`GitHub GraphQL error: ${gqlRes.status} ${gqlRes.statusText}`);
  process.exit(1);
}

const gqlJson = await gqlRes.json();
if (gqlJson.errors?.length) {
  console.error("GraphQL errors:", JSON.stringify(gqlJson.errors));
  process.exit(1);
}

const user = gqlJson.data.user;
const pinnedRepos = (user.pinnedItems?.nodes || []).filter(Boolean);
const cal = user.contributionsCollection.contributionCalendar;
const totalContrib = cal.totalContributions;
const weeks = cal.weeks;
const lastDate = weeks[weeks.length - 1].contributionDays.at(-1).date;
const sinceYear = (user.createdAt || "2019").slice(0, 4);

// Fetch real GitHub avatar and embed as base64 data URI (avoids GitHub Camo CSP blocking external SVG images)
const avRes = await fetch(user.avatarUrl);
if (!avRes.ok) {
  console.error(`Failed to fetch avatar: ${avRes.status}`);
  process.exit(1);
}
const avBuf = Buffer.from(await avRes.arrayBuffer());
const avMime = avRes.headers.get("content-type") || "image/jpeg";
const avatarUri = `data:${avMime};base64,${avBuf.toString("base64")}`;

const FONT_SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const FONT_MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

const FALLBACK_DESCRIPTIONS = {
  "sci-calc": "Scientific calculator for engineering, math, statistics, and Android (Capacitor).",
  "vega-providers": "Modular TypeScript provider extension collection with bundled build and dev server.",
  "celebrate-template": "Configurable static celebration page with 4-digit PIN lock and shuffled audio player.",
  "auto-subtitle-generator": "Browser-side subtitle generation utility built with vanilla HTML, CSS, and JavaScript.",
  "CameraSwitchPatch": "Kotlin and Gradle Android module for camera switch patching.",
};

const THEMES = {
  light: {
    backdrop: "#EFE9DA",
    backdropBorder: "#12151C",
    card: "#FFFDF7",
    header: "#FFF2BF",
    tray: "#F2F4F8",
    ink: "#12151C",
    muted: "#3A4252",
    border: "#12151C",
    subtle: "#D4DAE4",
    shadow: "#12151C",
    blue: "#1E5EFF",
    blueFg: "#FFFFFF",
    blueTxt: "#1E5EFF",
    amber: "#FFD43B",
    amberFg: "#12151C",
    mint: "#2CE59B",
    mintFg: "#12151C",
    coral: "#C62828",
    coralFg: "#FFFFFF",
    emptyTile: "#E8ECF2",
    emptyStroke: "#CBD3DF",
    t1: "#93C5FD",
    t2: "#3B82F6",
    t3: "#1E5EFF",
    t4: "#C62828",
  },
  dark: {
    backdrop: "#121722",
    backdropBorder: "#6B7E9E",
    card: "#1C2433",
    header: "#253145",
    tray: "#151C29",
    ink: "#F8FAFC",
    muted: "#C8D3E3",
    border: "#6B7E9E",
    subtle: "#34445E",
    shadow: "#070A10",
    blue: "#75A8FF",
    blueFg: "#12151C",
    blueTxt: "#75A8FF",
    amber: "#FFD43B",
    amberFg: "#12151C",
    mint: "#2CE59B",
    mintFg: "#12151C",
    coral: "#FF6B6B",
    coralFg: "#12151C",
    emptyTile: "#242F42",
    emptyStroke: "#3B4B66",
    t1: "#2A4D8A",
    t2: "#508BFF",
    t3: "#2CE59B",
    t4: "#FFD43B",
  },
};

function esc(str) {
  return String(str || "")
    .replace(/\u2014/g, ",")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapTwoLines(text, maxChars) {
  const clean = String(text || "").replace(/\u2014/g, ",").replace(/\s+/g, " ").trim();
  if (!clean) return ["Open-source repository by Rifgz24.", ""];
  const words = clean.split(" ");
  let l1 = "";
  let l2 = "";
  let onSecond = false;
  for (const w of words) {
    if (!onSecond) {
      const next = l1 ? `${l1} ${w}` : w;
      if (next.length <= maxChars) {
        l1 = next;
      } else {
        onSecond = true;
        l2 = w;
      }
    } else {
      const next = l2 ? `${l2} ${w}` : w;
      if (next.length <= maxChars - 3) {
        l2 = next;
      } else {
        if (!l2.endsWith("...")) l2 = `${l2.replace(/[.,;:\s]+$/, "")}...`;
        break;
      }
    }
  }
  return [l1, l2];
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Backdrop shell helpers for 800px master board
function backdropFullBand(t, h, cap = "mid") {
  if (cap === "top") {
    return `
  <path d="M2 18C2 9.163 9.163 2 18 2H782C790.837 2 798 9.163 798 18V${h}H2V18Z" fill="${t.backdrop}" />
  <path d="M2 ${h}V18C2 9.163 9.163 2 18 2H782C790.837 2 798 9.163 798 18V${h}" stroke="${t.backdropBorder}" stroke-width="2.5" fill="none" />`;
  }
  if (cap === "bottom") {
    return `
  <path d="M2 0H798V${h - 18}C798 ${h - 9.163} 790.837 ${h - 2} 782 ${h - 2}H18C9.163 ${h - 2} 2 ${h - 9.163} 2 ${h - 18}V0Z" fill="${t.backdrop}" />
  <path d="M2 0V${h - 18}C2 ${h - 9.163} 9.163 ${h - 2} 18 ${h - 2}H782C790.837 ${h - 2} 798 ${h - 9.163} 798 ${h - 18}V0" stroke="${t.backdropBorder}" stroke-width="2.5" fill="none" />`;
  }
  return `
  <rect x="2" y="0" width="796" height="${h}" fill="${t.backdrop}" />
  <line x1="2" y1="0" x2="2" y2="${h}" stroke="${t.backdropBorder}" stroke-width="2.5" />
  <line x1="798" y1="0" x2="798" y2="${h}" stroke="${t.backdropBorder}" stroke-width="2.5" />`;
}

function backdropSlice(t, w, h, side) {
  if (side === "left") {
    return `
  <rect x="2" y="0" width="${w - 2}" height="${h}" fill="${t.backdrop}" />
  <line x1="2" y1="0" x2="2" y2="${h}" stroke="${t.backdropBorder}" stroke-width="2.5" />`;
  }
  if (side === "right") {
    return `
  <rect x="0" y="0" width="${w - 2}" height="${h}" fill="${t.backdrop}" />
  <line x1="${w - 2}" y1="0" x2="${w - 2}" y2="${h}" stroke="${t.backdropBorder}" stroke-width="2.5" />`;
  }
  return `
  <rect x="0" y="0" width="${w}" height="${h}" fill="${t.backdrop}" />`;
}

function buildHero(mode) {
  const t = THEMES[mode];
  const h = 266;
  return `<svg width="800" height="${h}" viewBox="0 0 800 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="h-t h-d">
  <title id="h-t">rifgzAe (@${esc(user.login)}) Full-Stack Web and Mobile Developer</title>
  <desc id="h-d">Portfolio header for ${esc(user.name || user.login)}, building web apps, media tools, and Android apps since ${sinceYear}.</desc>
  <defs>
    <clipPath id="av"><rect x="46" y="82" width="128" height="128" rx="10" /></clipPath>
    <style>
      .f-disp { font-family: ${FONT_SANS}; font-weight: 800; }
      .f-body { font-family: ${FONT_SANS}; font-weight: 500; }
      .f-mono { font-family: ${FONT_MONO}; font-weight: 800; }
      .e1 { animation: rise 0.3s ease-out both; }
      .e2 { animation: rise 0.3s ease-out 0.1s both; }
      @keyframes rise { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
      @media (prefers-reduced-motion: reduce) { .e1, .e2 { animation: none; opacity: 1; transform: none; } }
    </style>
  </defs>
  ${backdropFullBand(t, h, "top")}

  <!-- Inner card flush x=24..776 (width 752) -->
  <rect x="29" y="25" width="747" height="226" rx="12" fill="${t.shadow}" />
  <rect x="24" y="20" width="747" height="226" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="2.2" />

  <path d="M24 32C24 25.373 29.373 20 36 20H759C765.627 20 771 25.373 771 32V62H24V32Z" fill="${t.header}" />
  <line x1="24" y1="62" x2="771" y2="62" stroke="${t.border}" stroke-width="2" />

  <rect x="42" y="34" width="12" height="12" rx="3" fill="${t.blue}" stroke="${t.border}" stroke-width="1.5" />
  <rect x="60" y="34" width="12" height="12" rx="3" fill="${t.amber}" stroke="${t.border}" stroke-width="1.5" />
  <text x="84" y="44.5" fill="${t.ink}" class="f-mono" font-size="12" letter-spacing="0.5">DEVELOPER PROFILE / GITHUB.COM/RIFGZ24</text>

  <rect x="618" y="30" width="136" height="22" rx="5" fill="${t.mint}" stroke="${t.border}" stroke-width="1.6" />
  <text x="686" y="45" text-anchor="middle" fill="${t.mintFg}" class="f-mono" font-size="11">ACTIVE SINCE ${sinceYear}</text>

  <g class="e1">
    <rect x="52" y="88" width="128" height="128" rx="10" fill="${t.amber}" stroke="${t.border}" stroke-width="2" />
    <rect x="46" y="82" width="128" height="128" rx="10" fill="${t.tray}" />
    <image href="${avatarUri}" x="46" y="82" width="128" height="128" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice" />
    <rect x="46" y="82" width="128" height="128" rx="10" stroke="${t.border}" stroke-width="2.2" fill="none" />
  </g>

  <g class="e2">
    <text x="204" y="118" fill="${t.ink}" class="f-disp" font-size="40" letter-spacing="-0.8">${esc(user.name || user.login)}</text>
    <rect x="360" y="89" width="96" height="26" rx="5" fill="${t.amber}" stroke="${t.border}" stroke-width="1.8" />
    <text x="408" y="106.5" text-anchor="middle" fill="${t.amberFg}" class="f-mono" font-size="12.5">@${esc(user.login)}</text>

    <text x="204" y="148" fill="${t.blueTxt}" class="f-disp" font-size="16.5">Full-Stack Web &amp; Mobile Developer</text>
    <text x="204" y="172" fill="${t.muted}" class="f-body" font-size="14.5">Building web apps, media tools, and Android utilities to ship.</text>

    <rect x="207" y="195" width="118" height="30" rx="6" fill="${t.shadow}" />
    <rect x="204" y="192" width="118" height="30" rx="6" fill="${t.blue}" stroke="${t.border}" stroke-width="1.8" />
    <text x="263" y="211.5" text-anchor="middle" fill="${t.blueFg}" class="f-mono" font-size="12">NEXT.JS 15</text>

    <rect x="335" y="195" width="120" height="30" rx="6" fill="${t.shadow}" />
    <rect x="332" y="192" width="120" height="30" rx="6" fill="${t.amber}" stroke="${t.border}" stroke-width="1.8" />
    <text x="392" y="211.5" text-anchor="middle" fill="${t.amberFg}" class="f-mono" font-size="12">TYPESCRIPT</text>

    <rect x="465" y="195" width="154" height="30" rx="6" fill="${t.shadow}" />
    <rect x="462" y="192" width="154" height="30" rx="6" fill="${t.tray}" stroke="${t.border}" stroke-width="1.8" />
    <text x="539" y="211.5" text-anchor="middle" fill="${t.ink}" class="f-mono" font-size="11.5">CAPACITOR / KOTLIN</text>

    <rect x="628" y="192" width="126" height="30" rx="6" fill="${t.tray}" stroke="${t.border}" stroke-width="1.6" />
    <text x="691" y="211.5" text-anchor="middle" fill="${t.muted}" class="f-mono" font-size="11">${totalContrib} / 12M</text>
  </g>
</svg>
`;
}

function buildActionSlice(mode, filename, label, variant, iconSvg, title, pos) {
  const t = THEMES[mode];
  const h = 64;
  // Exact 0.0px-error justified math on 800px master canvas (track x=24..771, width 747):
  // 4 buttons x 177px + 3 gaps x 13px = 747px -> global x: 24, 214, 404, 594
  const cfg = {
    s1: { w: 208, bx: 24, bw: 177, side: "left" },
    s2: { w: 192, bx: 6, bw: 177, side: "mid" },
    s3: { w: 192, bx: 4, bw: 177, side: "mid" },
    s4: { w: 208, bx: 2, bw: 177, side: "right" },
  }[pos];

  const styles = {
    mint: [t.mint, t.mintFg],
    amber: [t.amber, t.amberFg],
    blue: [t.blue, t.blueFg],
    card: [t.card, t.ink],
  };
  const [fill, fg] = styles[variant];
  const el = esc(label);
  const et = esc(title);

  const svg = `<svg width="${cfg.w}" height="${h}" viewBox="0 0 ${cfg.w} ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${et}">
  <title>${et}</title>
  ${backdropSlice(t, cfg.w, h, cfg.side)}
  <rect x="${cfg.bx + 4}" y="10" width="${cfg.bw}" height="44" rx="8" fill="${t.shadow}" />
  <rect x="${cfg.bx}" y="6" width="${cfg.bw}" height="44" rx="8" fill="${fill}" stroke="${t.border}" stroke-width="2" />
  <g transform="translate(${cfg.bx + 14}, 18)">
    ${iconSvg.replace(/CURRENT/g, fg)}
  </g>
  <text x="${cfg.bx + cfg.bw / 2 + 12}" y="33" text-anchor="middle" fill="${fg}" font-family="${FONT_MONO}" font-weight="800" font-size="12" letter-spacing="0.3">${el}</text>
</svg>
`;
  fs.writeFileSync(path.join(ASSETS_DIR, filename), svg, "utf8");
}

function buildSectionHeader(mode, num, title, rightLabel, rightPill = false) {
  const t = THEMES[mode];
  const h = 60;
  const et = esc(title);
  const er = esc(rightLabel);
  const rightMarkup = rightPill
    ? `<rect x="574" y="21" width="182" height="24" rx="5" fill="${t.blue}" stroke="${t.border}" stroke-width="1.5" />
  <text x="665" y="37" text-anchor="middle" fill="${t.blueFg}" font-family="${FONT_MONO}" font-weight="800" font-size="11">${er}</text>`
    : `<text x="754" y="37.5" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="11.5">${er}</text>`;

  return `<svg width="800" height="${h}" viewBox="0 0 800 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${num} ${et}">
  <title>${num} ${et}</title>
  ${backdropFullBand(t, h, "mid")}
  <rect x="29" y="17" width="747" height="40" rx="8" fill="${t.shadow}" />
  <rect x="24" y="13" width="747" height="40" rx="8" fill="${t.header}" stroke="${t.border}" stroke-width="2" />
  <rect x="34" y="21" width="34" height="24" rx="5" fill="${t.amber}" stroke="${t.border}" stroke-width="1.6" />
  <text x="51" y="37.5" text-anchor="middle" fill="${t.amberFg}" font-family="${FONT_MONO}" font-weight="800" font-size="12">${num}</text>
  <text x="80" y="38.5" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="800" font-size="16" letter-spacing="0.3">${et}</text>
  ${rightMarkup}
</svg>
`;
}

function buildPinnedCard(mode, repo, idx, layout) {
  // layout: "left" (400px, 50%), "right" (400px, 50%), or "full" (800px, 100%)
  const t = THEMES[mode];
  const h = 212;
  const isFull = layout === "full";
  const w = isFull ? 800 : 400;
  // Exact 0.0px-error justified math: Left 24..391 (367px), 13px gap, Right 404..771 (367px) -> 747px total!
  const cx = layout === "left" ? 24 : layout === "right" ? 4 : 24;
  const cw = isFull ? 747 : 367;
  const hasLive = Boolean(repo.homepageUrl);
  const lang = repo.primaryLanguage?.name || "Code";
  const rawDesc = repo.description || FALLBACK_DESCRIPTIONS[repo.name] || "Public repository by Rifgz24.";
  const [line1, line2] = wrapTwoLines(rawDesc, isFull ? 88 : 42);

  const badgeColors = [
    [t.amber, t.amberFg],
    [t.mint, t.mintFg],
    [t.blue, t.blueFg],
    [t.coral, t.coralFg],
  ];
  const [tbg, tfg] = hasLive ? [t.mint, t.mintFg] : badgeColors[idx % badgeColors.length];
  const topTag = hasLive ? "LIVE APP" : lang.toUpperCase();
  const topRight = hasLive
    ? repo.homepageUrl.replace(/^https?:\/\//, "").replace(/\/$/, "").toUpperCase()
    : `PINNED #0${idx + 1}`;

  const tagW = Math.max(82, topTag.length * 7.8 + 18);
  const langW = Math.max(88, lang.length * 7.8 + 20);
  const starText = repo.stargazerCount > 0 ? `${repo.stargazerCount} STAR${repo.stargazerCount > 1 ? "S" : ""}` : "PUBLIC REPO";

  const backdrop = isFull ? backdropFullBand(t, h, "mid") : backdropSlice(t, w, h, layout);

  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(repo.name)}: ${esc(rawDesc)}">
  <title>${esc(repo.name)}</title>
  ${backdrop}
  <rect x="${cx + 5}" y="11" width="${cw}" height="192" rx="11" fill="${t.shadow}" />
  <rect x="${cx}" y="6" width="${cw}" height="192" rx="11" fill="${t.card}" stroke="${t.border}" stroke-width="2.2" />

  <path d="M${cx} 17C${cx} 10.925 ${cx + 4.925} 6 ${cx + 11} 6H${cx + cw - 11}C${cx + cw - 4.925} 6 ${cx + cw} 10.925 ${cx + cw} 17V46H${cx}V17Z" fill="${t.header}" />
  <line x1="${cx}" y1="46" x2="${cx + cw}" y2="46" stroke="${t.border}" stroke-width="2" />

  <rect x="${cx + 14}" y="15" width="${tagW.toFixed(0)}" height="22" rx="5" fill="${tbg}" stroke="${t.border}" stroke-width="1.5" />
  <text x="${(cx + 14 + tagW / 2).toFixed(1)}" y="30" text-anchor="middle" fill="${tfg}" font-family="${FONT_MONO}" font-weight="800" font-size="10.5">${esc(topTag)}</text>

  <text x="${cx + cw - 14}" y="30.5" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">${esc(topRight)}</text>

  <text x="${cx + 18}" y="82" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="800" font-size="24" letter-spacing="-0.4">${esc(repo.name)}</text>
  <text x="${cx + 18}" y="109" fill="${t.muted}" font-family="${FONT_SANS}" font-weight="500" font-size="14">${esc(line1)}</text>
  <text x="${cx + 18}" y="129" fill="${t.muted}" font-family="${FONT_SANS}" font-weight="500" font-size="14">${esc(line2)}</text>

  <!-- Footer spec row -->
  <rect x="${cx + 18}" y="152" width="${langW.toFixed(0)}" height="26" rx="5" fill="${t.tray}" stroke="${t.subtle}" stroke-width="1.6" />
  <text x="${(cx + 18 + langW / 2).toFixed(1)}" y="169" text-anchor="middle" fill="${t.ink}" font-family="${FONT_MONO}" font-weight="800" font-size="11">${esc(lang.toUpperCase())}</text>

  <rect x="${cx + 26 + langW}" y="152" width="102" height="26" rx="5" fill="${t.tray}" stroke="${t.subtle}" stroke-width="1.6" />
  <text x="${(cx + 26 + langW + 51).toFixed(1)}" y="169" text-anchor="middle" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">${starText}</text>

  <rect x="${cx + cw - 102}" y="152" width="84" height="26" rx="5" fill="${t.blue}" stroke="${t.border}" stroke-width="1.5" />
  <text x="${cx + cw - 60}" y="169" text-anchor="middle" fill="${t.blueFg}" font-family="${FONT_MONO}" font-weight="800" font-size="10.5">OPEN REPO</text>
</svg>
`;
}

function buildStackCard(mode) {
  const t = THEMES[mode];
  const h = 212;
  const cols = [
    ["WEB & FRONTEND", t.blue, t.blueFg, ["TypeScript & JavaScript", "Next.js 15 & React", "Vite, Tailwind & PWA"]],
    ["MOBILE & ANDROID", t.amber, t.amberFg, ["Capacitor (Web + Android)", "Kotlin & Gradle (KTS)", "CameraSwitchPatch"]],
    ["INFRA & TOOLING", t.mint, t.mintFg, ["Node.js, REST & GraphQL", "Vercel Edge (sin1)", "Git & GitHub Actions"]],
  ];
  // Card x=24, width=747 -> 16px pad + 3 * 230 + 2 * 12.5 = 747
  const blocks = cols.map(([heading, bg, fg, items], i) => {
    const x = 40 + i * 242.5;
    const lines = items
      .map((item, li) => {
        const ly = 96 + li * 30;
        return `    <rect x="${x + 14}" y="${ly - 9}" width="7" height="7" rx="1.5" fill="${bg}" />
    <text x="${x + 29}" y="${ly - 1}" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="600" font-size="13.5">${esc(item)}</text>`;
      })
      .join("\n");
    return `  <g>
    <rect x="${x}" y="24" width="230" height="156" rx="9" fill="${t.tray}" stroke="${t.border}" stroke-width="1.8" />
    <rect x="${x + 14}" y="38" width="152" height="24" rx="5" fill="${bg}" stroke="${t.border}" stroke-width="1.4" />
    <text x="${x + 90}" y="54" text-anchor="middle" fill="${fg}" font-family="${FONT_MONO}" font-weight="800" font-size="11">${esc(heading)}</text>
${lines}
  </g>`;
  });

  return `<svg width="800" height="${h}" viewBox="0 0 800 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Technical Stack: Web and Frontend, Mobile and Android, Infra and Tooling">
  <title>Technical Stack</title>
  ${backdropFullBand(t, h, "mid")}
  <rect x="29" y="11" width="747" height="192" rx="11" fill="${t.shadow}" />
  <rect x="24" y="6" width="747" height="192" rx="11" fill="${t.card}" stroke="${t.border}" stroke-width="2.2" />
${blocks.join("\n")}
</svg>
`;
}

function buildContribCard(mode) {
  const t = THEMES[mode];
  const h = 212;
  const tilesMap = {
    NONE: t.emptyTile,
    FIRST_QUARTILE: t.t1,
    SECOND_QUARTILE: t.t2,
    THIRD_QUARTILE: t.t3,
    FOURTH_QUARTILE: t.t4,
  };
  const rects = [];
  const startX = 43;
  const startY = 60;
  const cell = 10.6;
  const gap = 2.8;
  weeks.slice(-53).forEach((week, wi) => {
    week.contributionDays.forEach((day, di) => {
      const x = startX + wi * (cell + gap);
      const y = startY + di * (cell + gap);
      const lvl = day.contributionLevel;
      const fill = tilesMap[lvl] || t.emptyTile;
      const stroke = lvl === "NONE" ? t.emptyStroke : t.border;
      const sw = lvl === "NONE" ? "0.8" : "1";
      rects.push(
        `    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"><title>${day.date}: ${day.contributionCount} contributions</title></rect>`
      );
    });
  });

  const legendLevels = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];
  const legendRects = legendLevels
    .map((lv, i) => {
      const fill = tilesMap[lv];
      const stroke = lv === "NONE" ? t.emptyStroke : t.border;
      return `    <rect x="${626 + i * 15}" y="170" width="11" height="11" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1" />`;
    })
    .join("\n");

  return `<svg width="800" height="${h}" viewBox="0 0 800 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="c-t c-d">
  <title id="c-t">GitHub Contribution Graph for ${esc(user.login)}</title>
  <desc id="c-d">Verified 12-month GitHub contribution graph showing ${totalContrib} contributions through ${lastDate}.</desc>
  ${backdropFullBand(t, h, "mid")}
  <rect x="29" y="11" width="747" height="192" rx="11" fill="${t.shadow}" />
  <rect x="24" y="6" width="747" height="192" rx="11" fill="${t.card}" stroke="${t.border}" stroke-width="2.2" />

  <path d="M24 17C24 10.925 28.925 6 35 6H760C766.075 6 771 10.925 771 17V44H24V17Z" fill="${t.header}" />
  <line x1="24" y1="44" x2="771" y2="44" stroke="${t.border}" stroke-width="2" />

  <text x="42" y="29.5" fill="${t.ink}" font-family="${FONT_MONO}" font-weight="800" font-size="12">12-MONTH CONTRIBUTION GRAPH</text>

  <rect x="574" y="14" width="180" height="22" rx="5" fill="${t.mint}" stroke="${t.border}" stroke-width="1.5" />
  <text x="664" y="29" text-anchor="middle" fill="${t.mintFg}" font-family="${FONT_MONO}" font-weight="800" font-size="11">${totalContrib} CONTRIBUTIONS</text>

  <g>
${rects.join("\n")}
  </g>

  <text x="43" y="179.5" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">SYNCED FROM GITHUB GRAPHQL API (${lastDate})</text>
  <text x="588" y="179.5" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">LESS</text>
${legendRects}
  <text x="712" y="179.5" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">MORE</text>
</svg>
`;
}

function buildSocialSlice(mode, filename, platform, handle, variant, iconSvg, pos) {
  const t = THEMES[mode];
  const h = 68;
  // Exact 0.0px-error justified math matching action bar: 24..771 (4 x 177px + 3 x 13px gaps)
  const cfg = {
    s1: { w: 208, bx: 24, bw: 177, side: "left" },
    s2: { w: 192, bx: 6, bw: 177, side: "mid" },
    s3: { w: 192, bx: 4, bw: 177, side: "mid" },
    s4: { w: 208, bx: 2, bw: 177, side: "right" },
  }[pos];

  const badgeColors = {
    coral: [t.coral, t.coralFg],
    amber: [t.amber, t.amberFg],
    blue: [t.blue, t.blueFg],
    mint: [t.mint, t.mintFg],
  };
  const [ib, ifg] = badgeColors[variant];
  const ep = esc(platform);
  const eh = esc(handle);

  const svg = `<svg width="${cfg.w}" height="${h}" viewBox="0 0 ${cfg.w} ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ep}: ${eh}">
  <title>${ep} ${eh}</title>
  ${backdropSlice(t, cfg.w, h, cfg.side)}
  <rect x="${cfg.bx + 4}" y="10" width="${cfg.bw}" height="50" rx="9" fill="${t.shadow}" />
  <rect x="${cfg.bx}" y="6" width="${cfg.bw}" height="50" rx="9" fill="${t.card}" stroke="${t.border}" stroke-width="2" />
  <rect x="${cfg.bx + 10}" y="15" width="32" height="32" rx="6" fill="${ib}" stroke="${t.border}" stroke-width="1.5" />
  <g transform="translate(${cfg.bx + 16}, 21)">
    ${iconSvg.replace(/CURRENT/g, ifg)}
  </g>
  <text x="${cfg.bx + 52}" y="28" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="800" font-size="10.5">${ep}</text>
  <text x="${cfg.bx + 52}" y="45" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="700" font-size="13">${eh}</text>
</svg>
`;
  fs.writeFileSync(path.join(ASSETS_DIR, filename), svg, "utf8");
}

function buildBottomCap(mode) {
  const t = THEMES[mode];
  const h = 24;
  return `<svg width="800" height="${h}" viewBox="0 0 800 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="">
  ${backdropFullBand(t, h, "bottom")}
</svg>
`;
}

// Clean old generated assets before writing fresh set
for (const f of fs.readdirSync(ASSETS_DIR)) {
  if (f.endsWith(".svg")) fs.unlinkSync(path.join(ASSETS_DIR, f));
}

const pinnedCountLabel =
  pinnedRepos.length === 1 ? "1 PINNED REPOSITORY" : `${pinnedRepos.length} PINNED REPOSITORIES`;

for (const m of ["light", "dark"]) {
  fs.writeFileSync(path.join(ASSETS_DIR, `hero-${m}.svg`), buildHero(m), "utf8");
  fs.writeFileSync(path.join(ASSETS_DIR, `sec-projects-${m}.svg`), buildSectionHeader(m, "01", "PINNED PROJECTS", pinnedCountLabel), "utf8");
  fs.writeFileSync(path.join(ASSETS_DIR, `sec-stack-${m}.svg`), buildSectionHeader(m, "02", "TECHNICAL STACK", "WEB / MOBILE / INFRA"), "utf8");
  fs.writeFileSync(path.join(ASSETS_DIR, `sec-activity-${m}.svg`), buildSectionHeader(m, "03", "CONTRIBUTIONS", `${totalContrib} IN 12 MONTHS`), "utf8");
  fs.writeFileSync(path.join(ASSETS_DIR, `sec-connect-${m}.svg`), buildSectionHeader(m, "04", "CONNECT & SOCIALS", "DISCORD: rifgggzzz_", true), "utf8");
  fs.writeFileSync(path.join(ASSETS_DIR, `stack-${m}.svg`), buildStackCard(m), "utf8");
  fs.writeFileSync(path.join(ASSETS_DIR, `contrib-${m}.svg`), buildContribCard(m), "utf8");
  fs.writeFileSync(path.join(ASSETS_DIR, `backdrop-bottom-${m}.svg`), buildBottomCap(m), "utf8");

  buildActionSlice(
    m, `btn-demo-${m}.svg`, "LIVE: TBDLER", "mint",
    '<polygon points="2,2 14,10 2,18" fill="CURRENT" />',
    "Open live TBDLER app", "s1"
  );
  buildActionSlice(
    m, `btn-repos-${m}.svg`, "ALL REPOS", "amber",
    '<rect x="2" y="2" width="14" height="16" rx="2" stroke="CURRENT" stroke-width="2.2" fill="none" /><line x1="5" y1="7" x2="13" y2="7" stroke="CURRENT" stroke-width="2" />',
    "Browse all GitHub repositories", "s2"
  );
  buildActionSlice(
    m, `btn-email-${m}.svg`, "EMAIL ME", "blue",
    '<rect x="1" y="3" width="18" height="14" rx="2.5" stroke="CURRENT" stroke-width="2.1" fill="none" /><path d="M2.5 5L10 11L17.5 5" stroke="CURRENT" stroke-width="2" fill="none" />',
    "Email zorifki24@gmail.com", "s3"
  );
  buildActionSlice(
    m, `btn-discuss-${m}.svg`, "DISCUSSIONS", "card",
    '<rect x="1" y="2" width="18" height="13" rx="3" stroke="CURRENT" stroke-width="2.1" fill="none" /><polygon points="5,15 5,20 10,15" fill="CURRENT" />',
    "Open GitHub Discussions", "s4"
  );

  buildSocialSlice(
    m, `soc-instagram-${m}.svg`, "INSTAGRAM", "@rifgz.ae", "coral",
    '<rect x="1" y="1" width="18" height="18" rx="5" stroke="CURRENT" stroke-width="2" fill="none" /><circle cx="10" cy="10" r="4" stroke="CURRENT" stroke-width="2" fill="none" /><circle cx="15" cy="5" r="1.3" fill="CURRENT" />',
    "s1"
  );
  buildSocialSlice(
    m, `soc-tiktok-${m}.svg`, "TIKTOK", "@rifgz_", "amber",
    '<path d="M12.5 2V13.8C12.5 16 10.8 17.6 8.6 17.6C6.4 17.6 4.8 16 4.8 13.8C4.8 11.6 6.4 10 8.6 10H9.4V12.4H8.6C7.8 12.4 7.2 13 7.2 13.8C7.2 14.6 7.8 15.2 8.6 15.2C9.4 15.2 10.1 14.6 10.1 13.8V2H12.5ZM12.5 4.2C13.6 5.8 15.2 6.8 17.2 6.9V9.3C15.3 9.2 13.7 8.4 12.5 7.2V4.2Z" fill="CURRENT" />',
    "s2"
  );
  buildSocialSlice(
    m, `soc-telegram-${m}.svg`, "TELEGRAM", "@lumiii01", "blue",
    '<polygon points="18,2 1.5,9 7.8,11.6 15.6,5 9.8,12.8 9.8,17.5 12.8,14.2 16,16.8" fill="CURRENT" />',
    "s3"
  );
  buildSocialSlice(
    m, `soc-email-${m}.svg`, "EMAIL", "zorifki24", "mint",
    '<rect x="1" y="3.5" width="18" height="13" rx="2.5" stroke="CURRENT" stroke-width="2" fill="none" /><path d="M2 5L10 11L18 5" stroke="CURRENT" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />',
    "s4"
  );

  // Dynamic Pinned Repos (2-column pairs 50%+50%, or 100% if odd last card)
  for (let i = 0; i < pinnedRepos.length; i += 2) {
    const r1 = pinnedRepos[i];
    const r2 = pinnedRepos[i + 1];
    if (r2) {
      fs.writeFileSync(path.join(ASSETS_DIR, `pinned-${slugify(r1.name)}-${m}.svg`), buildPinnedCard(m, r1, i, "left"), "utf8");
      fs.writeFileSync(path.join(ASSETS_DIR, `pinned-${slugify(r2.name)}-${m}.svg`), buildPinnedCard(m, r2, i + 1, "right"), "utf8");
    } else {
      fs.writeFileSync(path.join(ASSETS_DIR, `pinned-${slugify(r1.name)}-${m}.svg`), buildPinnedCard(m, r1, i, "full"), "utf8");
    }
  }
}

// Helper for zero-whitespace inline <picture> tags so 50%+50% and 26%+24%+24%+26% NEVER wrap!
function pic(base, alt, widthAttr, href = null) {
  const inner = `<picture><source media="(prefers-color-scheme: dark)" srcset="./assets/${base}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="./assets/${base}-light.svg"><img src="./assets/${base}-light.svg" alt="${esc(alt)}" width="${widthAttr}"></picture>`;
  return href ? `<a href="${href}">${inner}</a>` : inner;
}

const pinnedRows = [];
for (let i = 0; i < pinnedRepos.length; i += 2) {
  const r1 = pinnedRepos[i];
  const r2 = pinnedRepos[i + 1];
  const d1 = r1.description || FALLBACK_DESCRIPTIONS[r1.name] || "Pinned repository";
  if (r2) {
    const d2 = r2.description || FALLBACK_DESCRIPTIONS[r2.name] || "Pinned repository";
    pinnedRows.push(
      pic(`pinned-${slugify(r1.name)}`, `${r1.name}: ${d1}`, "50%", r1.url) +
      pic(`pinned-${slugify(r2.name)}`, `${r2.name}: ${d2}`, "50%", r2.url)
    );
  } else {
    pinnedRows.push(pic(`pinned-${slugify(r1.name)}`, `${r1.name}: ${d1}`, "100%", r1.url));
  }
}

const actionRow =
  pic("btn-demo", "Open live TBDLER web application", "26%", "https://tbdler.vercel.app") +
  pic("btn-repos", "Browse all GitHub repositories", "24%", `https://github.com/${USERNAME}?tab=repositories`) +
  pic("btn-email", "Send email to zorifki24@gmail.com", "24%", "mailto:zorifki24@gmail.com") +
  pic("btn-discuss", "Open GitHub Discussions", "26%", `https://github.com/${USERNAME}/${USERNAME}/discussions`);

const socialRow =
  pic("soc-instagram", "Instagram @rifgz.ae", "26%", "https://instagram.com/rifgz.ae") +
  pic("soc-tiktok", "TikTok @rifgz_", "24%", "https://tiktok.com/@rifgz_") +
  pic("soc-telegram", "Telegram @lumiii01", "24%", "https://t.me/lumiii01") +
  pic("soc-email", "Email zorifki24@gmail.com", "26%", "mailto:zorifki24@gmail.com");

const readmeOut = `<div align="center">
${pic("hero", `rifgzAe (@${user.login}) Full-Stack Web and Mobile Developer`, "100%")}<br>
${actionRow}<br>
${pic("sec-projects", "01 Pinned Projects", "100%")}<br>
<!-- PINNED:START -->
${pinnedRows.join("<br>\n")}
<!-- PINNED:END --><br>
${pic("sec-stack", "02 Technical Stack", "100%")}<br>
${pic("stack", "Technical Stack: Web and Frontend, Mobile and Android, Infra and Tooling", "100%", `https://github.com/${USERNAME}/CameraSwitchPatch`)}<br>
${pic("sec-activity", "03 Contributions", "100%")}<br>
${pic("contrib", `Verified 12-month GitHub contribution graph for ${user.login}`, "100%")}<br>
${pic("sec-connect", "04 Connect and Socials, Discord rifgggzzz_", "100%")}<br>
${socialRow}<br>
${pic("backdrop-bottom", "", "100%")}
</div>
`;

fs.writeFileSync(README_PATH, readmeOut, "utf8");
console.log(`Synced ${pinnedRepos.length} pinned repos (${pinnedRepos.map((r) => r.name).join(", ")}) and ${totalContrib} contributions into unified 800px Master Backdrop.`);
