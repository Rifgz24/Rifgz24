<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.svg" />
    <img src="./assets/hero-light.svg" alt="rifgzAe (@Rifgz24) retro arcade profile cartridge" width="860" height="236" />
  </picture>
</p>

<p align="center">
  <a href="https://tbdler.vercel.app"><strong>Open TBDLER live</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#quest-log"><strong>Browse Quest Log</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#loadout"><strong>View Loadout</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#live-activity"><strong>Watch Live Activity</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/Rifgz24/Rifgz24/discussions"><strong>Ask in Q&amp;A Discussions</strong></a>
</p>

<br />

## Flagship Ship: TBDLER

<p align="center">
  <a href="https://tbdler.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/boss-tbdler-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/boss-tbdler-light.svg" />
      <img src="./assets/boss-tbdler-light.svg" alt="TBDLER flagship web app card: Next.js 15 PWA, Multi-Cookie Pool, HMAC and SSRF Guard, Media and 2MB ZIP exporter" width="860" height="196" />
    </picture>
  </a>
</p>

<details>
<summary><strong>Inspect TBDLER architecture and deployment</strong></summary>

<br />

- **Live app:** [tbdler.vercel.app](https://tbdler.vercel.app) (deployed on Vercel Singapore `sin1`)
- **Repository:** [Rifgz24/TBDLER](https://github.com/Rifgz24/TBDLER)
- **Core flow:** Resolves TeraBox share links via `/api/resolve` and `/api/folder`, caches `jsToken` and folder results, rotates through a multi-cookie failover pool with cooldowns, and serves downloads through an HMAC-signed proxy with SSRF guards.
- **Delivery:** Direct 302 pre-signed CDN playback/download with a 2 MB chunked relay fallback for browser previews and ZIP folder exports.
- **Stack:** Next.js 15 (App Router), TypeScript 5, Tailwind CSS, PWA, optional Cloudflare Turnstile and rate limiting.

</details>

<br />

## Quest Log

Click any cartridge below to inspect what it does and jump to the source.

<details>
<summary><strong>STAGE 01 | sci-calc</strong> &nbsp;<code>TypeScript / Vite / Capacitor (Web + Android)</code></summary>

<br />

Scientific calculator built for math, statistics, and engineering work, packaged for both browsers and Android via Capacitor.

- Covers equation solving, matrices, vectors, complex numbers, numerical calculus, function tables, and Base-N conversions.
- Includes unit conversion, engineering constants, calculation history, memory variables, and full keyboard input.
- Source: [Rifgz24/sci-calc](https://github.com/Rifgz24/sci-calc)

</details>

<details>
<summary><strong>STAGE 02 | vega-providers</strong> &nbsp;<code>TypeScript / Node.js</code></summary>

<br />

Modular provider extension collection structured per provider (`providers/<name>/catalog.ts` and `meta.ts`) with a bundled build pipeline, local dev server, and manifest generator.

- Source: [Rifgz24/vega-providers](https://github.com/Rifgz24/vega-providers)

</details>

<details>
<summary><strong>STAGE 03 | celebrate-template</strong> &nbsp;<code>HTML / CSS / JavaScript</code></summary>

<br />

Static editable birthday page template with zero build step. Configure `script.js` to set a 4-digit PIN lock screen, shuffled local audio playlist, custom click SFX, wish writing screen, and a final gift redirect link.

- Source: [Rifgz24/celebrate-template](https://github.com/Rifgz24/celebrate-template)

</details>

<details>
<summary><strong>STAGE 04 | auto-subtitle-generator</strong> &nbsp;<code>JavaScript / HTML / CSS</code></summary>

<br />

Browser-based subtitle generation utility built with plain HTML, CSS, and JavaScript.

- Source: [Rifgz24/auto-subtitle-generator](https://github.com/Rifgz24/auto-subtitle-generator)

</details>

<details>
<summary><strong>STAGE 05 | CameraSwitchPatch</strong> &nbsp;<code>Kotlin / Gradle (Android)</code></summary>

<br />

Android Gradle module (`build.gradle.kts`) focused on camera switch patching.

- Source: [Rifgz24/CameraSwitchPatch](https://github.com/Rifgz24/CameraSwitchPatch)

</details>

<br />

## Loadout

| Domain | Tools Used in Shipped Repos |
| --- | --- |
| **Web Apps** | TypeScript, JavaScript, Next.js 15, React, Vite, Tailwind CSS, HTML5, CSS3, PWA |
| **Mobile & Android** | Capacitor, Kotlin, Gradle (`build.gradle.kts`) |
| **Shipping & Tooling** | Node.js, Vercel (`sin1`), Git, GitHub Actions |

<br />

## Live Activity

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/contrib-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/contrib-light.svg" />
    <img src="./assets/contrib-light.svg" alt="Verified 12-month GitHub contribution matrix for Rifgz24" width="860" height="196" />
  </picture>
</p>

<!-- ACTIVITY:START -->
| Updated (UTC) | Repository | Language | Notes |
| --- | --- | --- | --- |
| 2026-12-21 | [Rifgz24/TBDLER](https://github.com/Rifgz24/TBDLER) | TypeScript | TeraBox link resolver, folder browser, media player, and ZIP exporter built with Next.js and TypeScript. |
| 2026-12-21 | [Rifgz24/kernel-release](https://github.com/Rifgz24/kernel-release) | Plain | Repository updated |
| 2026-12-18 | [Rifgz24/vega-providers](https://github.com/Rifgz24/vega-providers) | TypeScript | Repository updated |
| 2026-10-07 | [Rifgz24/sci-calc](https://github.com/Rifgz24/sci-calc) | TypeScript | Repository updated |
| 2026-10-02 | [Rifgz24/CameraSwitchPatch](https://github.com/Rifgz24/CameraSwitchPatch) | HTML | Repository updated |
<!-- ACTIVITY:END -->

<details>
<summary><strong>How this profile stays updated</strong></summary>

<br />

- Every SVG asset ships in both light and dark Retro Arcade palettes using native `&lt;picture&gt;` media queries.
- The contribution matrix is generated from the GitHub GraphQL API (`contributionsCollection`), and the activity table above is built by [`.github/scripts/update-activity.mjs`](./.github/scripts/update-activity.mjs).
- Optional daily GitHub Actions templates (contribution snake and auto-sync) are ready under [`docs/workflows/`](./docs/workflows/).

</details>

<br />

---

<p align="center">
  <a href="https://github.com/Rifgz24?tab=repositories"><strong>All Repositories</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/Rifgz24/Rifgz24/discussions"><strong>Open a Q&amp;A Discussion</strong></a>
</p>
