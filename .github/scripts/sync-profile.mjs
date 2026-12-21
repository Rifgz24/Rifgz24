import crypto from "node:crypto";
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
    cyan: "#0E7490",
    cyanFg: "#FFFFFF",
    butter: "#FFF2BF",
    butterFg: "#12151C",
    logoInstagram: "#E1306C",
    logoThreads: "#12151C",
    logoTiktokMain: "#12151C",
    logoDiscord: "#5865F2",
    logoTelegram: "#1D8EC4",
    logoGmail: "#D93025",
    emptyTile: "#E8ECF2",
    emptyStroke: "#CBD3DF",
    t1: "#93C5FD",
    t2: "#3B82F6",
    t3: "#1E5EFF",
    t4: "#C62828",
  },
  dark: {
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
    cyan: "#5CE1E6",
    cyanFg: "#12151C",
    butter: "#FFF2BF",
    butterFg: "#12151C",
    logoInstagram: "#F45B8B",
    logoThreads: "#F8FAFC",
    logoTiktokMain: "#F8FAFC",
    logoDiscord: "#7984F5",
    logoTelegram: "#29B6F6",
    logoGmail: "#F26357",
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

// =========================================================================
// UNIFIED CARD COORDINATE SYSTEM (800px canvas)
// Every single card has EXACT outer edge x=2..794 (width 792px),
// hard shadow x=7..799 (+5px), header height 44px (y=2..46),
// and symmetric inner padding 18px (inner content x=20..776, width 756px).
// =========================================================================

function buildHero(mode) {
  const t = THEMES[mode];
  const h = 238;
  return `<svg width="800" height="${h}" viewBox="0 0 800 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="h-t h-d">
  <title id="h-t">rifgzAe (@${esc(user.login)}) Full-Stack Web and Mobile Developer</title>
  <desc id="h-d">Portfolio header for ${esc(user.name || user.login)}, building web apps, media tools, and Android apps since ${sinceYear}.</desc>
  <defs>
    <clipPath id="av"><rect x="26" y="68" width="132" height="132" rx="10" /></clipPath>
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

  <rect x="7" y="7" width="792" height="228" rx="12" fill="${t.shadow}" />
  <rect x="2" y="2" width="792" height="228" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="2.2" />

  <path d="M2 14C2 7.373 7.373 2 14 2H782C788.627 2 794 7.373 794 14V46H2V14Z" fill="${t.header}" />
  <line x1="2" y1="46" x2="794" y2="46" stroke="${t.border}" stroke-width="2" />

  <rect x="20" y="18" width="12" height="12" rx="3" fill="${t.blue}" stroke="${t.border}" stroke-width="1.5" />
  <rect x="38" y="18" width="12" height="12" rx="3" fill="${t.amber}" stroke="${t.border}" stroke-width="1.5" />
  <text x="62" y="28.5" fill="${t.ink}" class="f-mono" font-size="12" letter-spacing="0.5">DEVELOPER PROFILE / GITHUB.COM/RIFGZ24</text>

  <rect x="592" y="12" width="184" height="24" rx="5" fill="${t.mint}" stroke="${t.border}" stroke-width="1.6" />
  <text x="684" y="28" text-anchor="middle" fill="${t.mintFg}" class="f-mono" font-size="11">ACTIVE SINCE ${sinceYear}</text>

  <g class="e1">
    <rect x="32" y="74" width="132" height="132" rx="10" fill="${t.amber}" stroke="${t.border}" stroke-width="2" />
    <rect x="26" y="68" width="132" height="132" rx="10" fill="${t.tray}" />
    <image href="${avatarUri}" x="26" y="68" width="132" height="132" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice" />
    <rect x="26" y="68" width="132" height="132" rx="10" stroke="${t.border}" stroke-width="2.2" fill="none" />
  </g>

  <g class="e2">
    <text x="190" y="106" fill="${t.ink}" class="f-disp" font-size="42" letter-spacing="-0.8">${esc(user.name || user.login)}</text>
    <rect x="352" y="77" width="98" height="26" rx="5" fill="${t.amber}" stroke="${t.border}" stroke-width="1.8" />
    <text x="401" y="94.5" text-anchor="middle" fill="${t.amberFg}" class="f-mono" font-size="12.5">@${esc(user.login)}</text>

    <text x="190" y="137" fill="${t.blueTxt}" class="f-disp" font-size="17">Full-Stack Web &amp; Mobile Developer</text>
    <text x="190" y="161" fill="${t.muted}" class="f-body" font-size="14.5">Building production web apps, media tools, and Android utilities.</text>

    <rect x="193" y="182" width="104" height="30" rx="6" fill="${t.shadow}" />
    <rect x="190" y="179" width="104" height="30" rx="6" fill="${t.coral}" stroke="${t.border}" stroke-width="1.8" />
    <text x="242" y="198.5" text-anchor="middle" fill="${t.coralFg}" class="f-mono" font-size="12">RUST</text>

    <rect x="309" y="182" width="114" height="30" rx="6" fill="${t.shadow}" />
    <rect x="306" y="179" width="114" height="30" rx="6" fill="${t.blue}" stroke="${t.border}" stroke-width="1.8" />
    <text x="363" y="198.5" text-anchor="middle" fill="${t.blueFg}" class="f-mono" font-size="12">NEXT.JS</text>

    <rect x="435" y="182" width="132" height="30" rx="6" fill="${t.shadow}" />
    <rect x="432" y="179" width="132" height="30" rx="6" fill="${t.amber}" stroke="${t.border}" stroke-width="1.8" />
    <text x="498" y="198.5" text-anchor="middle" fill="${t.amberFg}" class="f-mono" font-size="12">TYPESCRIPT</text>

    <rect x="578" y="179" width="198" height="30" rx="6" fill="${t.tray}" stroke="${t.border}" stroke-width="1.6" />
    <text x="677" y="198.5" text-anchor="middle" fill="${t.muted}" class="f-mono" font-size="11.5">${totalContrib} CONTRIBS / YR</text>
  </g>
</svg>
`;
}

const WRITTEN_FILES = new Map();

function saveSvg(base, mode, svgContent) {
  const hash = crypto.createHash("sha256").update(svgContent, "utf8").digest("hex").slice(0, 6);
  const filename = `${base}-${mode}-${hash}.svg`;
  fs.writeFileSync(path.join(ASSETS_DIR, filename), svgContent, "utf8");
  WRITTEN_FILES.set(`${base}:${mode}`, filename);
}

function buildActionSlice(mode, base, label, variant, iconSvg, title, idx) {
  // 4 x 25% (200px each = 800px), flush outer x=2..794 (792px = 4*189 + 3*12 gaps)
  const t = THEMES[mode];
  const h = 54;
  const bxList = [2, 3, 4, 5]; // global: 2..191, 203..392, 404..593, 605..794 -> 12px exact gaps!
  const bx = bxList[idx];
  const bw = 189;
  const styles = {
    mint: [t.mint, t.mintFg],
    amber: [t.amber, t.amberFg],
    blue: [t.blue, t.blueFg],
    coral: [t.coral, t.coralFg],
    card: [t.card, t.ink],
  };
  const [fill, fg] = styles[variant];
  const el = esc(label);
  const et = esc(title);

  const svg = `<svg width="200" height="${h}" viewBox="0 0 200 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${et}">
  <title>${et}</title>
  <rect x="${bx + 5}" y="7" width="${bw}" height="44" rx="9" fill="${t.shadow}" />
  <rect x="${bx}" y="2" width="${bw}" height="44" rx="9" fill="${fill}" stroke="${t.border}" stroke-width="2.2" />
  <g transform="translate(${bx + 16}, 14)">
    ${iconSvg.replace(/CURRENT/g, fg)}
  </g>
  <text x="${bx + bw / 2 + 12}" y="29" text-anchor="middle" fill="${fg}" font-family="${FONT_MONO}" font-weight="800" font-size="12.5" letter-spacing="0.3">${el}</text>
</svg>
`;
  saveSvg(base, mode, svg);
}

function renderRepoPanel(t, repo, idx, px, py, pw, ph, isFull) {
  const hasLive = Boolean(repo.homepageUrl);
  const lang = repo.primaryLanguage?.name || "Code";
  const rawDesc = repo.description || FALLBACK_DESCRIPTIONS[repo.name] || "Public repository by Rifgz24.";
  const [line1, line2] = wrapTwoLines(rawDesc, isFull ? 90 : 42);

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
  const starText = repo.stargazerCount > 0 ? `${repo.stargazerCount} STAR${repo.stargazerCount > 1 ? "S" : ""}` : "PUBLIC";

  return `  <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="9" fill="${t.tray}" stroke="${t.border}" stroke-width="1.8" />
  <rect x="${px + 14}" y="${py + 14}" width="${tagW.toFixed(0)}" height="22" rx="5" fill="${tbg}" stroke="${t.border}" stroke-width="1.4" />
  <text x="${(px + 14 + tagW / 2).toFixed(1)}" y="${py + 29}" text-anchor="middle" fill="${tfg}" font-family="${FONT_MONO}" font-weight="800" font-size="10.5">${esc(topTag)}</text>
  <text x="${px + pw - 14}" y="${py + 29}" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">${esc(topRight)}</text>

  <text x="${px + 14}" y="${py + 66}" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="800" font-size="22" letter-spacing="-0.3">${esc(repo.name)}</text>
  <text x="${px + 14}" y="${py + 91}" fill="${t.muted}" font-family="${FONT_SANS}" font-weight="500" font-size="13.5">${esc(line1)}</text>
  <text x="${px + 14}" y="${py + 110}" fill="${t.muted}" font-family="${FONT_SANS}" font-weight="500" font-size="13.5">${esc(line2)}</text>

  <rect x="${px + 14}" y="${py + ph - 38}" width="${langW.toFixed(0)}" height="24" rx="5" fill="${t.card}" stroke="${t.subtle}" stroke-width="1.5" />
  <text x="${(px + 14 + langW / 2).toFixed(1)}" y="${py + ph - 22}" text-anchor="middle" fill="${t.ink}" font-family="${FONT_MONO}" font-weight="800" font-size="10.5">${esc(lang.toUpperCase())}</text>

  <rect x="${px + 22 + langW}" y="${py + ph - 38}" width="78" height="24" rx="5" fill="${t.card}" stroke="${t.subtle}" stroke-width="1.5" />
  <text x="${(px + 22 + langW + 39).toFixed(1)}" y="${py + ph - 22}" text-anchor="middle" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10">${starText}</text>

  <rect x="${px + pw - 96}" y="${py + ph - 38}" width="82" height="24" rx="5" fill="${t.blue}" stroke="${t.border}" stroke-width="1.4" />
  <text x="${px + pw - 55}" y="${py + ph - 22}" text-anchor="middle" fill="${t.blueFg}" font-family="${FONT_MONO}" font-weight="800" font-size="10">OPEN REPO</text>`;
}

// Unified Card 01: Header + 2 Pinned Repo panels inside ONE card (split horizontally 50%+50%, ZERO vertical seam!)
function buildPinnedUnifiedSlice(mode, repo, idx, side, includeHeader, totalPinned) {
  const t = THEMES[mode];
  const h = includeHeader ? 246 : 200;
  const w = side === "full" ? 800 : 400;
  const py = includeHeader ? 62 : 16;
  const ph = 166;
  const cardH = h - 10; // exact 3px bottom air below 5px shadow (matching all 6 blocks)
  const countLabel = totalPinned === 1 ? "1 PINNED REPO" : `${totalPinned} PINNED REPOS`;

  if (side === "full") {
    const headerSvg = includeHeader
      ? `<path d="M2 14C2 7.373 7.373 2 14 2H782C788.627 2 794 7.373 794 14V46H2V14Z" fill="${t.header}" />
  <line x1="2" y1="46" x2="794" y2="46" stroke="${t.border}" stroke-width="2" />
  <rect x="20" y="12" width="34" height="24" rx="5" fill="${t.amber}" stroke="${t.border}" stroke-width="1.6" />
  <text x="37" y="28.5" text-anchor="middle" fill="${t.amberFg}" font-family="${FONT_MONO}" font-weight="800" font-size="12">01</text>
  <text x="66" y="29.5" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="800" font-size="16" letter-spacing="0.3">PINNED PROJECTS</text>
  <rect x="592" y="12" width="184" height="24" rx="5" fill="${t.blue}" stroke="${t.border}" stroke-width="1.5" />
  <text x="684" y="28" text-anchor="middle" fill="${t.blueFg}" font-family="${FONT_MONO}" font-weight="800" font-size="11">${countLabel}</text>`
      : "";

    return `<svg width="800" height="${h}" viewBox="0 0 800 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="01 Pinned Projects: ${esc(repo.name)}">
  <title>${esc(repo.name)}</title>
  <rect x="7" y="7" width="792" height="${cardH}" rx="12" fill="${t.shadow}" />
  <rect x="2" y="2" width="792" height="${cardH}" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="2.2" />
  ${headerSvg}
${renderRepoPanel(t, repo, idx, 20, py, 756, ph, true)}
</svg>
`;
  }

  if (side === "left") {
    const headerSvg = includeHeader
      ? `<path d="M2 14C2 7.373 7.373 2 14 2H400V46H2V14Z" fill="${t.header}" />
  <line x1="2" y1="46" x2="400" y2="46" stroke="${t.border}" stroke-width="2" />
  <rect x="20" y="12" width="34" height="24" rx="5" fill="${t.amber}" stroke="${t.border}" stroke-width="1.6" />
  <text x="37" y="28.5" text-anchor="middle" fill="${t.amberFg}" font-family="${FONT_MONO}" font-weight="800" font-size="12">01</text>
  <text x="66" y="29.5" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="800" font-size="16" letter-spacing="0.3">PINNED PROJECTS</text>`
      : "";

    return `<svg width="400" height="${h}" viewBox="0 0 400 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="01 Pinned Projects: ${esc(repo.name)}">
  <title>${esc(repo.name)}</title>
  <!-- Left half of unified card shadow + body (flush at x=400) -->
  <path d="M7 19C7 12.373 12.373 7 19 7H400V${cardH + 7}H19C12.373 ${cardH + 7} 7 ${cardH + 1.627} 7 ${cardH - 5}V19Z" fill="${t.shadow}" />
  <path d="M2 14C2 7.373 7.373 2 14 2H400V${cardH + 2}H14C7.373 ${cardH + 2} 2 ${cardH - 3.373} 2 ${cardH - 10}V14Z" fill="${t.card}" />
  ${headerSvg}
  <path d="M400 2H14C7.373 2 2 7.373 2 14V${cardH - 10}C2 ${cardH - 3.373} 7.373 ${cardH + 2} 14 ${cardH + 2}H400" stroke="${t.border}" stroke-width="2.2" fill="none" />
${renderRepoPanel(t, repo, idx, 20, py, 368, ph, false)}
</svg>
`;
  }

  // Right half (x=0..400, outer right border at x=394 -> global 794, shadow to 399 -> global 799)
  const headerSvg = includeHeader
    ? `<path d="M0 2H382C388.627 2 394 7.373 394 14V46H0V2Z" fill="${t.header}" />
  <line x1="0" y1="46" x2="394" y2="46" stroke="${t.border}" stroke-width="2" />
  <rect x="192" y="12" width="184" height="24" rx="5" fill="${t.blue}" stroke="${t.border}" stroke-width="1.5" />
  <text x="284" y="28" text-anchor="middle" fill="${t.blueFg}" font-family="${FONT_MONO}" font-weight="800" font-size="11">${countLabel}</text>`
    : "";

  return `<svg width="400" height="${h}" viewBox="0 0 400 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pinned Project: ${esc(repo.name)}">
  <title>${esc(repo.name)}</title>
  <!-- Right half of unified card shadow + body (flush at x=0) -->
  <path d="M0 7H387C393.627 7 399 12.373 399 19V${cardH - 5}C399 ${cardH + 1.627} 393.627 ${cardH + 7} 387 ${cardH + 7}H0V7Z" fill="${t.shadow}" />
  <path d="M0 2H382C388.627 2 394 7.373 394 14V${cardH - 10}C394 ${cardH - 3.373} 388.627 ${cardH + 2} 382 ${cardH + 2}H0V2Z" fill="${t.card}" />
  ${headerSvg}
  <path d="M0 2H382C388.627 2 394 7.373 394 14V${cardH - 10}C394 ${cardH - 3.373} 388.627 ${cardH + 2} 382 ${cardH + 2}H0" stroke="${t.border}" stroke-width="2.2" fill="none" />
${renderRepoPanel(t, repo, idx, 8, py, 368, ph, false)}
</svg>
`;
}

// Unified Card 02: Header + 3 Stack Columns in ONE SVG
function buildStackUnified(mode) {
  const t = THEMES[mode];
  const h = 234;
  const cols = [
    ["WEB & FRONTEND", t.blue, t.blueFg, ["TypeScript & JavaScript", "Next.js & React", "Vite, Tailwind & PWA"]],
    ["SYSTEMS & MOBILE", t.amber, t.amberFg, ["Rust", "Capacitor (Web + Android)", "Kotlin & Gradle (KTS)"]],
    ["INFRA & TOOLING", t.mint, t.mintFg, ["Node.js, REST & GraphQL", "Vercel Edge (sin1)", "Git & GitHub Actions"]],
  ];
  // 3 x 240 + 2 x 18 = 756px (x=20..776, exact 18px symmetric padding!)
  const blocks = cols.map(([heading, bg, fg, items], i) => {
    const x = 20 + i * 258;
    const lines = items
      .map((item, li) => {
        const ly = 128 + li * 28;
        return `    <rect x="${x + 14}" y="${ly - 8}" width="7" height="7" rx="1.5" fill="${bg}" />
    <text x="${x + 29}" y="${ly - 1}" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="600" font-size="13.5">${esc(item)}</text>`;
      })
      .join("\n");
    return `  <g>
    <rect x="${x}" y="62" width="240" height="146" rx="9" fill="${t.tray}" stroke="${t.border}" stroke-width="1.8" />
    <rect x="${x + 14}" y="76" width="154" height="24" rx="5" fill="${bg}" stroke="${t.border}" stroke-width="1.4" />
    <text x="${x + 91}" y="92" text-anchor="middle" fill="${fg}" font-family="${FONT_MONO}" font-weight="800" font-size="11">${esc(heading)}</text>
${lines}
  </g>`;
  });

  return `<svg width="800" height="${h}" viewBox="0 0 800 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="02 Technical Stack: Web and Frontend, Mobile and Android, Infra and Tooling">
  <title>02 Technical Stack</title>
  <rect x="7" y="7" width="792" height="224" rx="12" fill="${t.shadow}" />
  <rect x="2" y="2" width="792" height="224" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="2.2" />

  <path d="M2 14C2 7.373 7.373 2 14 2H782C788.627 2 794 7.373 794 14V46H2V14Z" fill="${t.header}" />
  <line x1="2" y1="46" x2="794" y2="46" stroke="${t.border}" stroke-width="2" />

  <rect x="20" y="12" width="34" height="24" rx="5" fill="${t.amber}" stroke="${t.border}" stroke-width="1.6" />
  <text x="37" y="28.5" text-anchor="middle" fill="${t.amberFg}" font-family="${FONT_MONO}" font-weight="800" font-size="12">02</text>
  <text x="66" y="29.5" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="800" font-size="16" letter-spacing="0.3">TECHNICAL STACK</text>
  <rect x="592" y="12" width="184" height="24" rx="5" fill="${t.coral}" stroke="${t.border}" stroke-width="1.5" />
  <text x="684" y="28" text-anchor="middle" fill="${t.coralFg}" font-family="${FONT_MONO}" font-weight="800" font-size="11">WEB / SYSTEMS / INFRA</text>

${blocks.join("\n")}
</svg>
`;
}

// Unified Card 03: Header + 12-Month Contribution Graph in ONE SVG
function buildContribUnified(mode) {
  const t = THEMES[mode];
  const h = 234;
  const tilesMap = {
    NONE: t.emptyTile,
    FIRST_QUARTILE: t.t1,
    SECOND_QUARTILE: t.t2,
    THIRD_QUARTILE: t.t3,
    FOURTH_QUARTILE: t.t4,
  };
  const rects = [];
  const startX = 34;
  const startY = 74;
  const cell = 10.9;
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
      return `    <rect x="${646 + i * 15}" y="185" width="11" height="11" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1" />`;
    })
    .join("\n");

  return `<svg width="800" height="${h}" viewBox="0 0 800 ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="c-t c-d">
  <title id="c-t">03 Contributions for ${esc(user.login)}</title>
  <desc id="c-d">Verified 12-month GitHub contribution graph showing ${totalContrib} contributions through ${lastDate}.</desc>
  <rect x="7" y="7" width="792" height="224" rx="12" fill="${t.shadow}" />
  <rect x="2" y="2" width="792" height="224" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="2.2" />

  <path d="M2 14C2 7.373 7.373 2 14 2H782C788.627 2 794 7.373 794 14V46H2V14Z" fill="${t.header}" />
  <line x1="2" y1="46" x2="794" y2="46" stroke="${t.border}" stroke-width="2" />

  <rect x="20" y="12" width="34" height="24" rx="5" fill="${t.amber}" stroke="${t.border}" stroke-width="1.6" />
  <text x="37" y="28.5" text-anchor="middle" fill="${t.amberFg}" font-family="${FONT_MONO}" font-weight="800" font-size="12">03</text>
  <text x="66" y="29.5" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="800" font-size="16" letter-spacing="0.3">CONTRIBUTIONS</text>

  <rect x="592" y="12" width="184" height="24" rx="5" fill="${t.mint}" stroke="${t.border}" stroke-width="1.5" />
  <text x="684" y="28" text-anchor="middle" fill="${t.mintFg}" font-family="${FONT_MONO}" font-weight="800" font-size="11">${totalContrib} IN 12 MONTHS</text>

  <rect x="20" y="62" width="756" height="146" rx="9" fill="${t.tray}" stroke="${t.border}" stroke-width="1.8" />

  <g>
${rects.join("\n")}
  </g>

  <text x="34" y="194.5" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">SYNCED FROM GITHUB GRAPHQL API (${lastDate})</text>
  <text x="608" y="194.5" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">LESS</text>
${legendRects}
  <text x="730" y="194.5" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">MORE</text>
</svg>
`;
}

// Unified Card 04 CONNECT: Integrated header + 6 bold theme-colored brand logos directly on card surface (no inner tile boxes, no text labels)
// Slices: 18% (144) + 16% (128) + 16% (128) + 16% (128) + 16% (128) + 18% (144) = 100% (800px)
function buildSocialCard(mode, base, platform, handle, variant, iconSvg, colIdx) {
  const t = THEMES[mode];
  const cfg = [
    { w: 144, cx: 78 },
    { w: 128, cx: 64 },
    { w: 128, cx: 64 },
    { w: 128, cx: 64 },
    { w: 128, cx: 64 },
    { w: 144, cx: 62 },
  ][colIdx];
  const w = cfg.w;
  const cx = cfg.cx;
  const h = 122;
  const cardH = h - 10; // 112 -> bottom y=114, shadow y=119, 3px bottom air
  const rEdge = w - 6; // 138 in col 5 -> global 656 + 138 = 794!
  const sEdge = w - 1; // 143 in col 5 -> global 656 + 143 = 799!

  const logoColors = {
    instagram: t.logoInstagram,
    threads: t.logoThreads,
    tiktok: t.logoTiktokMain,
    discord: t.logoDiscord,
    telegram: t.logoTelegram,
    gmail: t.logoGmail,
  };
  const logoColor = logoColors[variant];
  const ep = esc(platform);
  const eh = esc(handle);

  let shell = "";
  let headerContent = "";
  if (colIdx === 0) {
    shell = `
  <path d="M7 19C7 12.373 12.373 7 19 7H${w}V${cardH + 7}H19C12.373 ${cardH + 7} 7 ${cardH + 1.627} 7 ${cardH - 5}V19Z" fill="${t.shadow}" />
  <path d="M2 14C2 7.373 7.373 2 14 2H${w}V${cardH + 2}H14C7.373 ${cardH + 2} 2 ${cardH - 3.373} 2 ${cardH - 10}V14Z" fill="${t.card}" />
  <path d="M2 14C2 7.373 7.373 2 14 2H${w}V46H2V14Z" fill="${t.header}" />
  <line x1="2" y1="46" x2="${w}" y2="46" stroke="${t.border}" stroke-width="2" />
  <path d="M${w} 2H14C7.373 2 2 7.373 2 14V${cardH - 10}C2 ${cardH - 3.373} 7.373 ${cardH + 2} 14 ${cardH + 2}H${w}" stroke="${t.border}" stroke-width="2.2" fill="none" />`;
    headerContent = `
  <rect x="20" y="12" width="32" height="24" rx="5" fill="${t.amber}" stroke="${t.border}" stroke-width="1.6" />
  <text x="36" y="28.5" text-anchor="middle" fill="${t.amberFg}" font-family="${FONT_MONO}" font-weight="800" font-size="12">04</text>
  <text x="60" y="29.5" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="800" font-size="15.5" letter-spacing="0.2">CONNECT</text>`;
  } else if (colIdx === 4) {
    shell = `
  <rect x="0" y="7" width="${w}" height="${cardH}" fill="${t.shadow}" />
  <rect x="0" y="2" width="${w}" height="${cardH}" fill="${t.card}" />
  <rect x="0" y="2" width="${w}" height="44" fill="${t.header}" />
  <line x1="0" y1="2" x2="${w}" y2="2" stroke="${t.border}" stroke-width="2.2" />
  <line x1="0" y1="46" x2="${w}" y2="46" stroke="${t.border}" stroke-width="2" />
  <line x1="0" y1="${cardH + 2}" x2="${w}" y2="${cardH + 2}" stroke="${t.border}" stroke-width="2.2" />`;
    headerContent = `
  <path d="M64 17C64 14.239 66.239 12 69 12H128V36H69C66.239 36 64 33.761 64 31V17Z" fill="${t.mint}" />
  <path d="M128 12H69C66.239 12 64 14.239 64 17V31C64 33.761 66.239 36 69 36H128" stroke="${t.border}" stroke-width="1.5" fill="none" />`;
  } else if (colIdx === 5) {
    shell = `
  <path d="M0 7H${sEdge - 12}C${sEdge - 5.373} 7 ${sEdge} 12.373 ${sEdge} 19V${cardH - 5}C${sEdge} ${cardH + 1.627} ${sEdge - 5.373} ${cardH + 7} ${sEdge - 12} ${cardH + 7}H0V7Z" fill="${t.shadow}" />
  <path d="M0 2H${rEdge - 12}C${rEdge - 5.373} 2 ${rEdge} 7.373 ${rEdge} 14V${cardH - 10}C${rEdge} ${cardH - 3.373} ${rEdge - 5.373} ${cardH + 2} ${rEdge - 12} ${cardH + 2}H0V2Z" fill="${t.card}" />
  <path d="M0 2H${rEdge - 12}C${rEdge - 5.373} 2 ${rEdge} 7.373 ${rEdge} 14V46H0V2Z" fill="${t.header}" />
  <line x1="0" y1="46" x2="${rEdge}" y2="46" stroke="${t.border}" stroke-width="2" />
  <path d="M0 2H${rEdge - 12}C${rEdge - 5.373} 2 ${rEdge} 7.373 ${rEdge} 14V${cardH - 10}C${rEdge} ${cardH - 3.373} ${rEdge - 5.373} ${cardH + 2} ${rEdge - 12} ${cardH + 2}H0" stroke="${t.border}" stroke-width="2.2" fill="none" />`;
    headerContent = `
  <path d="M0 12H115C117.761 12 120 14.239 120 17V31C120 33.761 117.761 36 115 36H0V12Z" fill="${t.mint}" />
  <path d="M0 12H115C117.761 12 120 14.239 120 17V31C120 33.761 117.761 36 115 36H0" stroke="${t.border}" stroke-width="1.5" fill="none" />
  <text x="28" y="28" text-anchor="middle" fill="${t.mintFg}" font-family="${FONT_MONO}" font-weight="800" font-size="11">6 LINKS</text>`;
  } else {
    shell = `
  <rect x="0" y="7" width="${w}" height="${cardH}" fill="${t.shadow}" />
  <rect x="0" y="2" width="${w}" height="${cardH}" fill="${t.card}" />
  <rect x="0" y="2" width="${w}" height="44" fill="${t.header}" />
  <line x1="0" y1="2" x2="${w}" y2="2" stroke="${t.border}" stroke-width="2.2" />
  <line x1="0" y1="46" x2="${w}" y2="46" stroke="${t.border}" stroke-width="2" />
  <line x1="0" y1="${cardH + 2}" x2="${w}" y2="${cardH + 2}" stroke="${t.border}" stroke-width="2.2" />`;
  }

  // Center 20x20 icon scaled 1.85x (37x37) cleanly inside y=46..114 (vertical center y=80 -> top y=61.5)
  const svg = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ep}: ${eh}">
  <title>${ep} (${eh})</title>
  ${shell}
  ${headerContent}
  <g transform="translate(${(cx - 18.5).toFixed(1)}, 61.5) scale(1.85)">
    ${iconSvg.replace(/CURRENT/g, logoColor)}
  </g>
</svg>
`;
  saveSvg(base, mode, svg);
}

// Clear stale assets
for (const f of fs.readdirSync(ASSETS_DIR)) {
  if (f.endsWith(".svg")) fs.unlinkSync(path.join(ASSETS_DIR, f));
}

for (const m of ["light", "dark"]) {
  saveSvg("hero", m, buildHero(m));
  saveSvg("stack", m, buildStackUnified(m));
  saveSvg("contrib", m, buildContribUnified(m));

  buildActionSlice(
    m, "btn-demo", "LIVE: TBDLER", "mint",
    '<polygon points="2,2 14,10 2,18" fill="CURRENT" />',
    "Open live TBDLER app", 0
  );
  buildActionSlice(
    m, "btn-repos", "ALL REPOS", "amber",
    '<rect x="2" y="2" width="14" height="16" rx="2" stroke="CURRENT" stroke-width="2.2" fill="none" /><line x1="5" y1="7" x2="13" y2="7" stroke="CURRENT" stroke-width="2" />',
    "Browse all GitHub repositories", 1
  );
  buildActionSlice(
    m, "btn-email", "EMAIL ME", "blue",
    '<rect x="1" y="3" width="18" height="14" rx="2.5" stroke="CURRENT" stroke-width="2.1" fill="none" /><path d="M2.5 5L10 11L17.5 5" stroke="CURRENT" stroke-width="2" fill="none" />',
    "Email zorifki24@gmail.com", 2
  );
  buildActionSlice(
    m, "btn-discuss", "DISCUSSIONS", "coral",
    '<path d="M2 3C2 1.895 2.895 1 4 1H14C15.105 1 16 1.895 16 3V10C16 11.105 15.105 12 14 12H8L4 15.5V12H4C2.895 12 2 11.105 2 10V3Z" fill="CURRENT" /><path d="M17.5 6H18.5C19.328 6 20 6.672 20 7.5V13.5C20 14.328 19.328 15 18.5 15H17.5V18L14 15H10" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" />',
    "Open GitHub Discussions", 3
  );

  for (let i = 0; i < pinnedRepos.length; i += 2) {
    const r1 = pinnedRepos[i];
    const r2 = pinnedRepos[i + 1];
    const isFirstRow = i === 0;
    if (r2) {
      saveSvg(`pinned-${slugify(r1.name)}`, m, buildPinnedUnifiedSlice(m, r1, i, "left", isFirstRow, pinnedRepos.length));
      saveSvg(`pinned-${slugify(r2.name)}`, m, buildPinnedUnifiedSlice(m, r2, i + 1, "right", isFirstRow, pinnedRepos.length));
    } else {
      saveSvg(`pinned-${slugify(r1.name)}`, m, buildPinnedUnifiedSlice(m, r1, i, "full", isFirstRow, pinnedRepos.length));
    }
  }

  // All 6 social channels in official brand colors directly on Card 04 CONNECT!
  buildSocialCard(
    m, "soc-instagram", "INSTAGRAM", "@rifgz.ae", "instagram",
    '<rect x="1.5" y="1.5" width="17" height="17" rx="5" stroke="CURRENT" stroke-width="2.1" fill="none" /><circle cx="10" cy="10" r="4" stroke="CURRENT" stroke-width="2.1" fill="none" /><circle cx="15" cy="5.2" r="1.35" fill="CURRENT" />',
    0
  );
  buildSocialCard(
    m, "soc-threads", "THREADS", "@rifgz.ae", "threads",
    '<circle cx="10" cy="10" r="8.2" stroke="CURRENT" stroke-width="2" fill="none" /><path d="M13.2 9.5C13.2 7.6 11.9 6.5 10 6.5C8 6.5 6.8 7.8 6.8 9.8C6.8 11.7 8 13 9.9 13C11.4 13 12.6 12.2 13 10.9M13.2 9.5V11.2C13.2 12.3 13.8 13 14.8 13" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" fill="none" />',
    1
  );
  buildSocialCard(
    m, "soc-tiktok", "TIKTOK", "@rifgz_", "tiktok",
    '<g transform="translate(-0.8,-0.8)"><path d="M12.5 2V13.8C12.5 16 10.8 17.6 8.6 17.6C6.4 17.6 4.8 16 4.8 13.8C4.8 11.6 6.4 10 8.6 10H9.4V12.4H8.6C7.8 12.4 7.2 13 7.2 13.8C7.2 14.6 7.8 15.2 8.6 15.2C9.4 15.2 10.1 14.6 10.1 13.8V2H12.5ZM12.5 4.2C13.6 5.8 15.2 6.8 17.2 6.9V9.3C15.3 9.2 13.7 8.4 12.5 7.2V4.2Z" fill="#25F4EE" /></g><g transform="translate(0.8,0.8)"><path d="M12.5 2V13.8C12.5 16 10.8 17.6 8.6 17.6C6.4 17.6 4.8 16 4.8 13.8C4.8 11.6 6.4 10 8.6 10H9.4V12.4H8.6C7.8 12.4 7.2 13 7.2 13.8C7.2 14.6 7.8 15.2 8.6 15.2C9.4 15.2 10.1 14.6 10.1 13.8V2H12.5ZM12.5 4.2C13.6 5.8 15.2 6.8 17.2 6.9V9.3C15.3 9.2 13.7 8.4 12.5 7.2V4.2Z" fill="#FE2C55" /></g><path d="M12.5 2V13.8C12.5 16 10.8 17.6 8.6 17.6C6.4 17.6 4.8 16 4.8 13.8C4.8 11.6 6.4 10 8.6 10H9.4V12.4H8.6C7.8 12.4 7.2 13 7.2 13.8C7.2 14.6 7.8 15.2 8.6 15.2C9.4 15.2 10.1 14.6 10.1 13.8V2H12.5ZM12.5 4.2C13.6 5.8 15.2 6.8 17.2 6.9V9.3C15.3 9.2 13.7 8.4 12.5 7.2V4.2Z" fill="CURRENT" />',
    2
  );
  buildSocialCard(
    m, "soc-discord", "DISCORD", "rifgggzzz_", "discord",
    '<path d="M16.9 4.2A14.5 14.5 0 0 0 13.3 3.1L12.9 3.9A13.4 13.4 0 0 0 7.1 3.9L6.7 3.1A14.5 14.5 0 0 0 3.1 4.2C0.9 7.6 0.3 10.9 0.6 14.1A14.8 14.8 0 0 0 5 16.4L5.9 14.9A9.6 9.6 0 0 1 4.5 14.2L4.8 13.9A10.4 10.4 0 0 0 15.2 13.9L15.5 14.2A9.6 9.6 0 0 1 14.1 14.9L15 16.4A14.8 14.8 0 0 0 19.4 14.1C19.8 10.4 18.7 7.1 16.9 4.2ZM6.8 12.1C5.9 12.1 5.2 11.3 5.2 10.3C5.2 9.3 5.9 8.5 6.8 8.5C7.7 8.5 8.4 9.3 8.4 10.3C8.4 11.3 7.7 12.1 6.8 12.1ZM13.2 12.1C12.3 12.1 11.6 11.3 11.6 10.3C11.6 9.3 12.3 8.5 13.2 8.5C14.1 8.5 14.8 9.3 14.8 10.3C14.8 11.3 14.1 12.1 13.2 12.1Z" fill="CURRENT" />',
    3
  );
  buildSocialCard(
    m, "soc-telegram", "TELEGRAM", "@lumiii01", "telegram",
    '<polygon points="18.5,2.2 1.2,9.1 7.6,11.7 15.6,5.1 9.8,12.9 9.8,17.8 12.9,14.4 16.3,17.1" fill="CURRENT" />',
    4
  );
  buildSocialCard(
    m, "soc-email", "EMAIL", "zorifki24", "gmail",
    '<rect x="1.2" y="3.5" width="17.6" height="13" rx="2.5" stroke="CURRENT" stroke-width="2.1" fill="none" /><path d="M2.2 5.2L10 11.2L17.8 5.2" stroke="CURRENT" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round" />',
    5
  );
}

function pic(base, alt, widthAttr, href = null) {
  const df = WRITTEN_FILES.get(`${base}:dark`);
  const lf = WRITTEN_FILES.get(`${base}:light`);
  const inner = `<picture><source media="(prefers-color-scheme: dark)" srcset="./assets/${df}"><source media="(prefers-color-scheme: light)" srcset="./assets/${lf}"><img src="./assets/${lf}" alt="${esc(alt)}" width="${widthAttr}"></picture>`;
  return href ? `<a href="${href}">${inner}</a>` : inner;
}

const pinnedBlocks = [];
for (let i = 0; i < pinnedRepos.length; i += 2) {
  const r1 = pinnedRepos[i];
  const r2 = pinnedRepos[i + 1];
  const d1 = r1.description || FALLBACK_DESCRIPTIONS[r1.name] || "Pinned repository";
  if (r2) {
    const d2 = r2.description || FALLBACK_DESCRIPTIONS[r2.name] || "Pinned repository";
    pinnedBlocks.push(
      pic(`pinned-${slugify(r1.name)}`, `01 Pinned Projects: ${r1.name} (${d1})`, "50%", r1.url) +
      pic(`pinned-${slugify(r2.name)}`, `${r2.name} (${d2})`, "50%", r2.url)
    );
  } else {
    pinnedBlocks.push(
      pic(`pinned-${slugify(r1.name)}`, `01 Pinned Projects: ${r1.name} (${d1})`, "100%", r1.url)
    );
  }
}

const actionRow =
  pic("btn-demo", "Open live TBDLER web application", "25%", "https://tbdler.vercel.app") +
  pic("btn-repos", "Browse all GitHub repositories", "25%", `https://github.com/${USERNAME}?tab=repositories`) +
  pic("btn-email", "Send email to zorifki24@gmail.com", "25%", "mailto:zorifki24@gmail.com") +
  pic("btn-discuss", "Open GitHub Discussions", "25%", `https://github.com/${USERNAME}/${USERNAME}/discussions`);

const connectRow =
  pic("soc-instagram", "04 Connect: Instagram @rifgz.ae", "18%", "https://instagram.com/rifgz.ae") +
  pic("soc-threads", "Threads @rifgz.ae", "16%", "https://www.threads.com/@rifgz.ae") +
  pic("soc-tiktok", "TikTok @rifgz_", "16%", "https://tiktok.com/@rifgz_") +
  pic("soc-discord", "Discord rifgggzzz_", "16%") +
  pic("soc-telegram", "Telegram @lumiii01", "16%", "https://t.me/lumiii01") +
  pic("soc-email", "Email zorifki24@gmail.com", "18%", "mailto:zorifki24@gmail.com");

const readmeOut = `<div align="center">
${pic("hero", `rifgzAe (@${user.login}) Full-Stack Web and Mobile Developer`, "100%")}<br>
${actionRow}<br>
<!-- PINNED:START -->
${pinnedBlocks.join("<br>\n")}
<!-- PINNED:END --><br>
${pic("stack", "02 Technical Stack: Web and Frontend, Systems and Mobile, Infra and Tooling", "100%")}<br>
${pic("contrib", `03 Contributions: ${totalContrib} verified GitHub contributions in 12 months`, "100%")}<br>
${connectRow}
</div>
`;

fs.writeFileSync(README_PATH, readmeOut, "utf8");
console.log(`Synced ${pinnedRepos.length} pinned repos into unified self-contained cards (exact 792px track across all 6 blocks).`);
