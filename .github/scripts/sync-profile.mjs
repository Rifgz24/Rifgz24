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
  console.error("GITHUB_TOKEN (or logged-in gh CLI) is required to query GitHub GraphQL pinnedItems.");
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
const displayName = user.name || user.login;
const sinceYear = (user.createdAt || "2019").slice(0, 4);
const pinned = (user.pinnedItems?.nodes || []).filter(Boolean);
const cal = user.contributionsCollection.contributionCalendar;
const totalContrib = cal.totalContributions;
const weeks = cal.weeks;
const lastDate = weeks[weeks.length - 1]?.contributionDays?.slice(-1)[0]?.date || "";

let avatarUri = "";
const avRes = await fetch(user.avatarUrl);
if (avRes.ok) {
  const ct = avRes.headers.get("content-type") || "image/jpeg";
  const buf = Buffer.from(await avRes.arrayBuffer());
  avatarUri = `data:${ct};base64,${buf.toString("base64")}`;
}

const FALLBACK_DESCRIPTIONS = {
  "sci-calc": "Scientific calculator for engineering, mathematics, statistics, and Android (Capacitor).",
  "vega-providers": "Modular provider extension architecture in TypeScript with bundled build and dev server.",
  "auto-subtitle-generator": "Browser-side subtitle generation utility built with plain HTML, CSS, and JavaScript.",
  "CameraSwitchPatch": "Android Gradle module (Kotlin) for camera switch patching.",
};

const FONT_SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const FONT_MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

const INK = "#111114";
const YELLOW = "#FFD43B";
const CORAL = "#FF5252";
const CYAN = "#5CE1E6";
const MINT = "#2CE59B";
const COBALT = "#1D5EFF";

// Unified Bright Pop custom backdrop system (Light & Dark)
const THEMES = {
  light: {
    backdrop: "#FFF7D6",
    card: "#FFFDF5",
    tray: "#F4EFE2",
    ink: "#111114",
    muted: "#3F3D36",
    border: "#111114",
    subtle: "#DCD4C0",
    shadow: "#111114",
    empty_tile: "#EBE4D3",
    empty_stroke: "#D4CBB5",
  },
  dark: {
    backdrop: "#1F1D2B",
    card: "#282538",
    tray: "#181622",
    ink: "#FFFDF5",
    muted: "#DDD7C9",
    border: "#9A95B8",
    subtle: "#3C3854",
    shadow: "#0B0A12",
    empty_tile: "#2E2B40",
    empty_stroke: "#464161",
  },
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\u2014/g, ",");
}

function wrapLines(text, maxChars, maxLines = 2) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  const used = lines.join(" ").split(/\s+/).length;
  if (used < words.length && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = (last.length > maxChars - 3 ? last.slice(0, maxChars - 3) : last) + "...";
  }
  return lines;
}

function writeSvg(name, content) {
  fs.writeFileSync(path.join(ASSETS_DIR, name), content, "utf8");
}

function buildHero(mode) {
  const t = THEMES[mode];
  return `<svg width="752" height="236" viewBox="0 0 752 236" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="h-t h-d">
  <title id="h-t">${esc(displayName)} (@${esc(USERNAME)}) Full-Stack Web and Mobile Developer</title>
  <desc id="h-d">Bright pop developer portfolio header for ${esc(displayName)}, building web apps, media tools, and Android apps since ${sinceYear}.</desc>
  <defs>
    <clipPath id="av">
      <rect x="34" y="70" width="124" height="124" rx="10" />
    </clipPath>
    <style>
      .f-disp { font-family: ${FONT_SANS}; font-weight: 900; }
      .f-body { font-family: ${FONT_SANS}; font-weight: 600; }
      .f-mono { font-family: ${FONT_MONO}; font-weight: 800; }
      .e1 { animation: rise 0.3s ease-out both; }
      .e2 { animation: rise 0.3s ease-out 0.1s both; }
      @keyframes rise { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
      @media (prefers-reduced-motion: reduce) { .e1, .e2 { animation: none; opacity: 1; transform: none; } }
    </style>
  </defs>

  <!-- Custom outer backdrop plate -->
  <rect x="7" y="7" width="740" height="224" rx="14" fill="${t.shadow}" />
  <rect x="2" y="2" width="740" height="224" rx="14" fill="${t.backdrop}" stroke="${t.border}" stroke-width="2.5" />

  <!-- Sunny Yellow top bar -->
  <path d="M2 16C2 8.268 8.268 2 16 2H728C735.732 2 742 8.268 742 16V42H2V16Z" fill="${YELLOW}" stroke="${t.border}" stroke-width="2.5" />
  <rect x="20" y="15" width="12" height="12" rx="3" fill="${CORAL}" stroke="${INK}" stroke-width="1.6" />
  <rect x="37" y="15" width="12" height="12" rx="3" fill="${CYAN}" stroke="${INK}" stroke-width="1.6" />
  <text x="60" y="25.5" fill="${INK}" class="f-mono" font-size="11.5" letter-spacing="0.5">DEVELOPER PROFILE // GITHUB.COM/${esc(USERNAME.toUpperCase())}</text>

  <rect x="598" y="11" width="128" height="21" rx="5" fill="${MINT}" stroke="${INK}" stroke-width="1.8" />
  <text x="662" y="25" text-anchor="middle" fill="${INK}" class="f-mono" font-size="10.5">ACTIVE SINCE ${sinceYear}</text>

  <!-- Inner balanced studio card -->
  <rect x="16" y="54" width="712" height="156" rx="10" fill="${t.card}" stroke="${t.border}" stroke-width="2" />

  <!-- Avatar with Coral frame -->
  <g class="e1">
    <rect x="40" y="76" width="124" height="124" rx="10" fill="${CORAL}" stroke="${INK}" stroke-width="2" />
    <rect x="34" y="70" width="124" height="124" rx="10" fill="${t.tray}" />
    ${avatarUri ? `<image href="${avatarUri}" x="34" y="70" width="124" height="124" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice" />` : ""}
    <rect x="34" y="70" width="124" height="124" rx="10" stroke="${INK}" stroke-width="2.4" fill="none" />
  </g>

  <!-- Identity & bright keycaps -->
  <g class="e2">
    <text x="184" y="102" fill="${t.ink}" class="f-disp" font-size="36" letter-spacing="-0.8">${esc(displayName)}</text>
    <rect x="330" y="75" width="90" height="25" rx="5" fill="${YELLOW}" stroke="${INK}" stroke-width="1.8" />
    <text x="375" y="91.5" text-anchor="middle" fill="${INK}" class="f-mono" font-size="12">@${esc(USERNAME)}</text>

    <text x="184" y="128" fill="${mode === "dark" ? CYAN : COBALT}" class="f-disp" font-size="15">Full-Stack Web &amp; Mobile Developer</text>
    <text x="184" y="150" fill="${t.muted}" class="f-body" font-size="13.5">Building web apps, media utilities, and Android tools with Next.js &amp; TS.</text>

    <!-- 3 bright solid specialty chips + live counter -->
    <rect x="187" y="170" width="108" height="27" rx="5" fill="${INK}" />
    <rect x="184" y="167" width="108" height="27" rx="5" fill="${CORAL}" stroke="${INK}" stroke-width="1.8" />
    <text x="238" y="184.5" text-anchor="middle" fill="${INK}" class="f-mono" font-size="11">NEXT.JS 15</text>

    <rect x="305" y="170" width="108" height="27" rx="5" fill="${INK}" />
    <rect x="302" y="167" width="108" height="27" rx="5" fill="${CYAN}" stroke="${INK}" stroke-width="1.8" />
    <text x="356" y="184.5" text-anchor="middle" fill="${INK}" class="f-mono" font-size="11">TYPESCRIPT</text>

    <rect x="423" y="170" width="132" height="27" rx="5" fill="${INK}" />
    <rect x="420" y="167" width="132" height="27" rx="5" fill="${MINT}" stroke="${INK}" stroke-width="1.8" />
    <text x="486" y="184.5" text-anchor="middle" fill="${INK}" class="f-mono" font-size="11">ANDROID / PWA</text>

    <rect x="572" y="167" width="140" height="27" rx="5" fill="${t.tray}" stroke="${t.border}" stroke-width="1.6" />
    <text x="642" y="184.5" text-anchor="middle" fill="${t.ink}" class="f-mono" font-size="10.5">${totalContrib} COMMITS / 12M</text>
  </g>
</svg>
`;
}

function buildSectionHeader(mode, num, title, rightLabel) {
  const t = THEMES[mode];
  return `<svg width="752" height="48" viewBox="0 0 752 48" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${num} ${esc(title)}">
  <title>${num} ${esc(title)}</title>
  <rect x="6" y="6" width="740" height="38" rx="9" fill="${t.shadow}" />
  <rect x="2" y="2" width="740" height="38" rx="9" fill="${YELLOW}" stroke="${t.border}" stroke-width="2.2" />
  <rect x="11" y="9" width="32" height="24" rx="5" fill="${INK}" />
  <text x="27" y="25" text-anchor="middle" fill="${YELLOW}" font-family="${FONT_MONO}" font-weight="800" font-size="11.5">${num}</text>
  <text x="54" y="26" fill="${INK}" font-family="${FONT_SANS}" font-weight="900" font-size="14.5" letter-spacing="0.3">${esc(title)}</text>
  <rect x="564" y="10" width="166" height="22" rx="5" fill="${t.backdrop}" stroke="${INK}" stroke-width="1.5" />
  <text x="647" y="24.5" text-anchor="middle" fill="${t.ink}" font-family="${FONT_MONO}" font-weight="800" font-size="10">${esc(rightLabel)}</text>
</svg>
`;
}

function buildActionBtn(mode, label, fill, fg, iconSvg, title) {
  const t = THEMES[mode];
  return `<svg width="182" height="50" viewBox="0 0 182 50" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <rect x="6" y="6" width="172" height="40" rx="8" fill="${t.shadow}" />
  <rect x="2" y="2" width="172" height="40" rx="8" fill="${fill}" stroke="${t.border}" stroke-width="2.2" />
  ${iconSvg.replace(/CURRENT/g, fg)}
  <text x="98" y="26.5" text-anchor="middle" fill="${fg}" font-family="${FONT_MONO}" font-weight="800" font-size="11" letter-spacing="0.3">${esc(label)}</text>
</svg>
`;
}

function buildPinnedCard(mode, repo, idx) {
  const t = THEMES[mode];
  const lang = repo.primaryLanguage?.name || "Code";
  const desc = repo.description || FALLBACK_DESCRIPTIONS[repo.name] || "Pinned GitHub repository.";
  const lines = wrapLines(desc, 42, 2);
  const updated = (repo.pushedAt || "").slice(0, 10);
  const hasLive = Boolean(repo.homepageUrl);
  const liveHost = hasLive ? repo.homepageUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";

  const headerCycle = [YELLOW, CYAN, CORAL, MINT];
  const headerBg = hasLive ? MINT : headerCycle[idx % headerCycle.length];
  const tagText = hasLive ? "LIVE APP" : lang.toUpperCase();
  const tagW = Math.max(76, tagText.length * 7.5 + 16);

  const metaParts = [lang];
  if (repo.stargazerCount > 0) metaParts.push(`${repo.stargazerCount} STAR${repo.stargazerCount > 1 ? "S" : ""}`);
  if (updated) metaParts.push(`UPDATED ${updated}`);
  const footerMeta = metaParts.join("  /  ");

  return `<svg width="370" height="192" viewBox="0 0 370 192" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(repo.name)}: ${esc(desc)}">
  <title>${esc(repo.name)}</title>
  <!-- Unified outer backdrop frame -->
  <rect x="7" y="7" width="358" height="180" rx="12" fill="${t.shadow}" />
  <rect x="2" y="2" width="358" height="180" rx="12" fill="${t.backdrop}" stroke="${t.border}" stroke-width="2.4" />

  <!-- Vivid solid cartridge header -->
  <path d="M2 14C2 7.373 7.373 2 14 2H348C354.627 2 360 7.373 360 14V40H2V14Z" fill="${headerBg}" stroke="${t.border}" stroke-width="2.4" />

  <rect x="14" y="10" width="${tagW.toFixed(0)}" height="20" rx="4" fill="${INK}" />
  <text x="${(14 + tagW / 2).toFixed(1)}" y="23.5" text-anchor="middle" fill="${headerBg}" font-family="${FONT_MONO}" font-weight="800" font-size="10">${esc(tagText)}</text>

  <text x="346" y="24" text-anchor="end" fill="${INK}" font-family="${FONT_MONO}" font-weight="800" font-size="10">${hasLive ? esc(liveHost.toUpperCase()) : "OPEN REPO"}</text>

  <!-- Inner studio card plate -->
  <rect x="12" y="50" width="338" height="120" rx="8" fill="${t.card}" stroke="${t.border}" stroke-width="1.8" />

  <text x="24" y="80" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="900" font-size="22" letter-spacing="-0.4">${esc(repo.name)}</text>
  <text x="24" y="104" fill="${t.muted}" font-family="${FONT_SANS}" font-weight="600" font-size="13">${esc(lines[0] || "")}</text>
  <text x="24" y="122" fill="${t.muted}" font-family="${FONT_SANS}" font-weight="500" font-size="13">${esc(lines[1] || "")}</text>

  <rect x="24" y="136" width="314" height="24" rx="5" fill="${t.tray}" stroke="${t.subtle}" stroke-width="1.4" />
  <text x="34" y="152" fill="${t.ink}" font-family="${FONT_MONO}" font-weight="700" font-size="10.5">${esc(footerMeta)}</text>
</svg>
`;
}

function buildStackCard(mode) {
  const t = THEMES[mode];
  const cols = [
    ["WEB & FRONTEND", CORAL, INK, ["TypeScript & JavaScript", "Next.js 15 & React", "Vite, Tailwind & PWA"]],
    ["MOBILE & ANDROID", CYAN, INK, ["Capacitor (Web + Android)", "Kotlin & Gradle (KTS)", "CameraSwitchPatch"]],
    ["INFRA & TOOLING", MINT, INK, ["Node.js, REST & GraphQL", "Vercel Edge (sin1)", "Git & GitHub Actions"]],
  ];
  const blocks = cols.map(([heading, bg, fg, items], idx) => {
    const x = 16 + idx * 240;
    const rows = items
      .map((item, li) => {
        const y = 84 + li * 27;
        return `    <rect x="${x + 14}" y="${y - 8}" width="6" height="6" rx="1.5" fill="${bg}" stroke="${INK}" stroke-width="1" />
    <text x="${x + 28}" y="${y - 1.5}" fill="${t.ink}" font-family="${FONT_SANS}" font-weight="600" font-size="12.5">${esc(item)}</text>`;
      })
      .join("\n");
    return `  <g>
    <rect x="${x}" y="18" width="228" height="148" rx="10" fill="${t.card}" stroke="${t.border}" stroke-width="2" />
    <path d="M${x} 28C${x} 22.477 ${x + 4.477} 18 ${x + 10} 18H${x + 218}C${x + 223.523} 18 ${x + 228} 22.477 ${x + 228} 28V52H${x}V28Z" fill="${bg}" stroke="${t.border}" stroke-width="2" />
    <text x="${x + 114}" y="39.5" text-anchor="middle" fill="${fg}" font-family="${FONT_MONO}" font-weight="900" font-size="11">${esc(heading)}</text>
${rows}
  </g>`;
  });

  return `<svg width="752" height="192" viewBox="0 0 752 192" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Technical Stack: Web and Frontend, Mobile and Android, Infra and Tooling">
  <title>Technical Stack</title>
  <rect x="7" y="7" width="740" height="180" rx="14" fill="${t.shadow}" />
  <rect x="2" y="2" width="740" height="180" rx="14" fill="${t.backdrop}" stroke="${t.border}" stroke-width="2.5" />
${blocks.join("\n")}
</svg>
`;
}

function buildContrib(mode) {
  const t = THEMES[mode];
  const tilesMap = {
    NONE: t.empty_tile,
    FIRST_QUARTILE: CYAN,
    SECOND_QUARTILE: COBALT,
    THIRD_QUARTILE: MINT,
    FOURTH_QUARTILE: CORAL,
  };
  const rects = [];
  const startX = 24;
  const startY = 58;
  const cell = 10;
  const gap = 3.2;
  const sliceWeeks = weeks.slice(-53);
  sliceWeeks.forEach((week, wi) => {
    week.contributionDays.forEach((day, di) => {
      const x = startX + wi * (cell + gap);
      const y = startY + di * (cell + gap);
      const lvl = day.contributionLevel;
      const fill = tilesMap[lvl] || t.empty_tile;
      const stroke = lvl === "NONE" ? t.empty_stroke : INK;
      const sw = lvl === "NONE" ? "0.8" : "1.1";
      rects.push(
        `    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"><title>${day.date}: ${day.contributionCount} contributions</title></rect>`
      );
    });
  });

  const levels = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];
  const legend = levels
    .map((lv, i) => {
      const fill = tilesMap[lv];
      const stroke = lv === "NONE" ? t.empty_stroke : INK;
      return `    <rect x="${606 + i * 14}" y="162" width="10" height="10" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1" />`;
    })
    .join("\n");

  return `<svg width="752" height="192" viewBox="0 0 752 192" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="c-t c-d">
  <title id="c-t">GitHub Contribution Graph for ${esc(USERNAME)}</title>
  <desc id="c-d">Verified 12-month GitHub contribution graph showing ${totalContrib} contributions through ${lastDate}.</desc>
  <rect x="7" y="7" width="740" height="180" rx="14" fill="${t.shadow}" />
  <rect x="2" y="2" width="740" height="180" rx="14" fill="${t.backdrop}" stroke="${t.border}" stroke-width="2.5" />

  <path d="M2 16C2 8.268 8.268 2 16 2H728C735.732 2 742 8.268 742 16V40H2V16Z" fill="${CYAN}" stroke="${t.border}" stroke-width="2.5" />
  <text x="24" y="25" fill="${INK}" font-family="${FONT_MONO}" font-weight="900" font-size="11.5">12-MONTH CONTRIBUTION GRAPH</text>

  <rect x="556" y="9" width="168" height="22" rx="5" fill="${MINT}" stroke="${INK}" stroke-width="1.6" />
  <text x="640" y="23.5" text-anchor="middle" fill="${INK}" font-family="${FONT_MONO}" font-weight="900" font-size="10.5">${totalContrib} CONTRIBUTIONS</text>

  <rect x="14" y="48" width="716" height="124" rx="8" fill="${t.card}" stroke="${t.border}" stroke-width="1.8" />

  <g>
${rects.join("\n")}
  </g>

  <text x="24" y="169" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="700" font-size="10">GITHUB GRAPHQL SYNC (${lastDate})</text>
  <text x="574" y="169" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="800" font-size="10">LESS</text>
${legend}
  <text x="682" y="169" fill="${t.muted}" font-family="${FONT_MONO}" font-weight="800" font-size="10">MORE</text>
</svg>
`;
}

function buildSocialBtn(mode, platform, handle, fill, fg, iconSvg) {
  const t = THEMES[mode];
  return `<svg width="144" height="54" viewBox="0 0 144 54" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(platform)}: ${esc(handle)}">
  <title>${esc(platform)} ${esc(handle)}</title>
  <rect x="6" y="6" width="134" height="44" rx="8" fill="${t.shadow}" />
  <rect x="2" y="2" width="134" height="44" rx="8" fill="${fill}" stroke="${t.border}" stroke-width="2.2" />
  <g transform="translate(12, 14) scale(0.95)">
    ${iconSvg.replace(/CURRENT/g, fg)}
  </g>
  <text x="41" y="21" fill="${fg}" font-family="${FONT_MONO}" font-weight="900" font-size="9.5" letter-spacing="0.3">${esc(platform)}</text>
  <text x="41" y="36" fill="${fg}" font-family="${FONT_SANS}" font-weight="700" font-size="11">${esc(handle)}</text>
</svg>
`;
}

for (const file of fs.readdirSync(ASSETS_DIR)) {
  if (file.startsWith("pinned-")) {
    fs.unlinkSync(path.join(ASSETS_DIR, file));
  }
}

const pinnedSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

for (const m of ["light", "dark"]) {
  writeSvg(`hero-${m}.svg`, buildHero(m));
  writeSvg(
    `sec-projects-${m}.svg`,
    buildSectionHeader(m, "01", "PINNED PROJECTS", `${pinned.length} PINNED REPOSITOR${pinned.length === 1 ? "Y" : "IES"}`)
  );
  writeSvg(`sec-stack-${m}.svg`, buildSectionHeader(m, "02", "TECHNICAL STACK", "WEB / MOBILE / INFRA"));
  writeSvg(`sec-activity-${m}.svg`, buildSectionHeader(m, "03", "CONTRIBUTIONS", `${totalContrib} IN 12 MONTHS`));
  writeSvg(`sec-connect-${m}.svg`, buildSectionHeader(m, "04", "CONNECT", "DIRECT CHANNELS"));

  writeSvg(`stack-${m}.svg`, buildStackCard(m));
  writeSvg(`contrib-${m}.svg`, buildContrib(m));

  writeSvg(
    `btn-demo-${m}.svg`,
    buildActionBtn(m, "LIVE: TBDLER", MINT, INK, '<polygon points="15,14 27,22 15,30" fill="CURRENT" />', "Open live TBDLER app")
  );
  writeSvg(
    `btn-repos-${m}.svg`,
    buildActionBtn(
      m,
      "REPOSITORIES",
      YELLOW,
      INK,
      '<rect x="14" y="14" width="14" height="15" rx="2" stroke="CURRENT" stroke-width="2" fill="none" /><line x1="17" y1="19" x2="25" y2="19" stroke="CURRENT" stroke-width="1.8" />',
      "Browse all GitHub repositories"
    )
  );
  writeSvg(
    `btn-email-${m}.svg`,
    buildActionBtn(
      m,
      "EMAIL DIRECT",
      CORAL,
      INK,
      '<rect x="13" y="15" width="17" height="13" rx="2" stroke="CURRENT" stroke-width="2" fill="none" /><path d="M14.5 17L21.5 22L28.5 17" stroke="CURRENT" stroke-width="1.8" fill="none" />',
      "Email zorifki24@gmail.com"
    )
  );
  writeSvg(
    `btn-discuss-${m}.svg`,
    buildActionBtn(
      m,
      "DISCUSSIONS",
      COBALT,
      "#FFFFFF",
      '<rect x="13" y="14" width="17" height="12" rx="2.5" stroke="CURRENT" stroke-width="2" fill="none" /><polygon points="17,26 17,31 22,26" fill="CURRENT" />',
      "Open GitHub Discussions"
    )
  );

  pinned.forEach((repo, idx) => {
    const slug = pinnedSlug(repo.name);
    writeSvg(`pinned-${slug}-${m}.svg`, buildPinnedCard(m, repo, idx));
  });

  writeSvg(
    `soc-instagram-${m}.svg`,
    buildSocialBtn(
      m,
      "INSTAGRAM",
      "@rifgz.ae",
      CORAL,
      INK,
      '<rect x="1" y="1" width="18" height="18" rx="5" stroke="CURRENT" stroke-width="2" fill="none" /><circle cx="10" cy="10" r="4" stroke="CURRENT" stroke-width="2" fill="none" /><circle cx="15" cy="5" r="1.3" fill="CURRENT" />'
    )
  );
  writeSvg(
    `soc-tiktok-${m}.svg`,
    buildSocialBtn(
      m,
      "TIKTOK",
      "@rifgz_",
      YELLOW,
      INK,
      '<path d="M12.5 2V13.8C12.5 16 10.8 17.6 8.6 17.6C6.4 17.6 4.8 16 4.8 13.8C4.8 11.6 6.4 10 8.6 10H9.4V12.4H8.6C7.8 12.4 7.2 13 7.2 13.8C7.2 14.6 7.8 15.2 8.6 15.2C9.4 15.2 10.1 14.6 10.1 13.8V2H12.5ZM12.5 4.2C13.6 5.8 15.2 6.8 17.2 6.9V9.3C15.3 9.2 13.7 8.4 12.5 7.2V4.2Z" fill="CURRENT" />'
    )
  );
  writeSvg(
    `soc-telegram-${m}.svg`,
    buildSocialBtn(
      m,
      "TELEGRAM",
      "@lumiii01",
      CYAN,
      INK,
      '<polygon points="18,2 1.5,9 7.8,11.6 15.6,5 9.8,12.8 9.8,17.5 12.8,14.2 16,16.8" fill="CURRENT" />'
    )
  );
  writeSvg(
    `soc-email-${m}.svg`,
    buildSocialBtn(
      m,
      "EMAIL",
      "zorifki24",
      MINT,
      INK,
      '<rect x="1" y="3.5" width="18" height="13" rx="2.5" stroke="CURRENT" stroke-width="2" fill="none" /><path d="M2 5L10 11L18 5" stroke="CURRENT" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />'
    )
  );
  writeSvg(
    `soc-discord-${m}.svg`,
    buildSocialBtn(
      m,
      "DISCORD",
      "rifgggzzz_",
      COBALT,
      "#FFFFFF",
      '<rect x="1.5" y="4" width="17" height="12" rx="4" stroke="CURRENT" stroke-width="2" fill="none" /><circle cx="7.5" cy="10" r="1.6" fill="CURRENT" /><circle cx="12.5" cy="10" r="1.6" fill="CURRENT" />'
    )
  );
}

const pinnedRows = [];
for (let i = 0; i < pinned.length; i += 2) {
  const pair = pinned.slice(i, i + 2);
  const items = pair
    .map((repo) => {
      const slug = pinnedSlug(repo.name);
      const desc = esc(repo.description || FALLBACK_DESCRIPTIONS[repo.name] || "Pinned repository");
      return `  <a href="${repo.url}">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/pinned-${slug}-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/pinned-${slug}-light.svg" />
      <img src="./assets/pinned-${slug}-light.svg" alt="${esc(repo.name)}: ${desc}" width="370" height="192" />
    </picture>
  </a>`;
    })
    .join("\n");
  pinnedRows.push(`<p align="center">\n${items}\n</p>`);
}

const readmeContent = `<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.svg" />
    <img src="./assets/hero-light.svg" alt="${esc(displayName)} (@${esc(USERNAME)}) Full-Stack Web and Mobile Developer" width="752" height="236" />
  </picture>
</p>

<p align="center">
  <a href="https://tbdler.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/btn-demo-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/btn-demo-light.svg" />
      <img src="./assets/btn-demo-light.svg" alt="Open live TBDLER app" width="182" height="50" />
    </picture>
  </a>
  <a href="https://github.com/${USERNAME}?tab=repositories">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/btn-repos-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/btn-repos-light.svg" />
      <img src="./assets/btn-repos-light.svg" alt="Browse all GitHub repositories" width="182" height="50" />
    </picture>
  </a>
  <a href="mailto:zorifki24@gmail.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/btn-email-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/btn-email-light.svg" />
      <img src="./assets/btn-email-light.svg" alt="Email zorifki24@gmail.com" width="182" height="50" />
    </picture>
  </a>
  <a href="https://github.com/${USERNAME}/${USERNAME}/discussions">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/btn-discuss-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/btn-discuss-light.svg" />
      <img src="./assets/btn-discuss-light.svg" alt="Open GitHub Discussions" width="182" height="50" />
    </picture>
  </a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/sec-projects-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/sec-projects-light.svg" />
    <img src="./assets/sec-projects-light.svg" alt="01 Pinned Projects" width="752" height="48" />
  </picture>
</p>

<!-- PINNED:START -->
${pinnedRows.join("\n\n")}
<!-- PINNED:END -->

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/sec-stack-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/sec-stack-light.svg" />
    <img src="./assets/sec-stack-light.svg" alt="02 Technical Stack" width="752" height="48" />
  </picture>
</p>

<p align="center">
  <a href="https://github.com/${USERNAME}/CameraSwitchPatch">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/stack-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/stack-light.svg" />
      <img src="./assets/stack-light.svg" alt="Technical Stack: Web and Frontend, Mobile and Android, Infra and Tooling" width="752" height="192" />
    </picture>
  </a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/sec-activity-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/sec-activity-light.svg" />
    <img src="./assets/sec-activity-light.svg" alt="03 Contributions" width="752" height="48" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/contrib-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/contrib-light.svg" />
    <img src="./assets/contrib-light.svg" alt="Verified 12-month GitHub contribution graph for ${USERNAME}" width="752" height="192" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/sec-connect-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/sec-connect-light.svg" />
    <img src="./assets/sec-connect-light.svg" alt="04 Connect" width="752" height="48" />
  </picture>
</p>

<p align="center">
  <a href="https://instagram.com/rifgz.ae">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/soc-instagram-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/soc-instagram-light.svg" />
      <img src="./assets/soc-instagram-light.svg" alt="Instagram @rifgz.ae" width="144" height="54" />
    </picture>
  </a>
  <a href="https://tiktok.com/@rifgz_">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/soc-tiktok-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/soc-tiktok-light.svg" />
      <img src="./assets/soc-tiktok-light.svg" alt="TikTok @rifgz_" width="144" height="54" />
    </picture>
  </a>
  <a href="https://t.me/lumiii01">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/soc-telegram-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/soc-telegram-light.svg" />
      <img src="./assets/soc-telegram-light.svg" alt="Telegram @lumiii01" width="144" height="54" />
    </picture>
  </a>
  <a href="mailto:zorifki24@gmail.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/soc-email-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/soc-email-light.svg" />
      <img src="./assets/soc-email-light.svg" alt="Email zorifki24@gmail.com" width="144" height="54" />
    </picture>
  </a>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/soc-discord-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/soc-discord-light.svg" />
    <img src="./assets/soc-discord-light.svg" alt="Discord handle rifgggzzz_" width="144" height="54" />
  </picture>
</p>
`;

fs.writeFileSync(README_PATH, readmeContent, "utf8");
console.log(`Synced Bright Pop backdrop for ${pinned.length} pinned repos (${pinned.map((r) => r.name).join(", ")}) and ${totalContrib} contributions.`);
