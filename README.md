<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.svg" />
    <img src="./assets/hero-light.svg" alt="rifgzAe (@Rifgz24) Bright Pop Retro Arcade Profile Cartridge" width="860" height="268" />
  </picture>
</p>

<p align="center">
  <a href="https://tbdler.vercel.app"><img src="./assets/btn-play.svg" alt="Open TBDLER live app on Vercel" width="204" height="52" /></a>
  <a href="#cartridge-shelf"><img src="./assets/btn-shelf.svg" alt="Jump to Cartridge Shelf projects" width="204" height="52" /></a>
  <a href="#socials-and-co-op"><img src="./assets/btn-socials.svg" alt="Jump to Socials and Co-op links" width="204" height="52" /></a>
  <a href="https://github.com/Rifgz24/Rifgz24/discussions/new?category=q-a&amp;title=Hi+rifgzAe!"><img src="./assets/btn-guestbook.svg" alt="Sign the guestbook in GitHub Discussions" width="204" height="52" /></a>
</p>

<br />

## Cartridge Shelf

<p align="center">
  <a href="https://tbdler.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/card-tbdler-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/card-tbdler-light.svg" />
      <img src="./assets/card-tbdler-light.svg" alt="TBDLER flagship web app card: Next.js 15 PWA, Multi-Cookie Pool, HMAC and SSRF Guard, HLS and 2MB ZIP" width="860" height="206" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/Rifgz24/sci-calc"><img src="./assets/cart-scicalc.svg" alt="sci-calc: Scientific calculator for engineering and math on Web and Android" width="420" height="162" /></a>
  <a href="https://github.com/Rifgz24/vega-providers"><img src="./assets/cart-vega.svg" alt="vega-providers: Modular TypeScript provider extensions" width="420" height="162" /></a>
</p>

<p align="center">
  <a href="https://github.com/Rifgz24/celebrate-template"><img src="./assets/cart-celebrate.svg" alt="celebrate-template: Editable birthday page with PIN lock and audio player" width="420" height="162" /></a>
  <a href="https://github.com/Rifgz24/auto-subtitle-generator"><img src="./assets/cart-subtitles.svg" alt="auto-subtitle-generator: Browser-side subtitle generator in vanilla JavaScript" width="420" height="162" /></a>
</p>

<details>
<summary><strong>Inspect TBDLER architecture, Android patch, and full toolbelt</strong></summary>

<br />

**TBDLER Architecture** ([Live app](https://tbdler.vercel.app) / [Repo](https://github.com/Rifgz24/TBDLER))
- Resolves TeraBox share links via `/api/resolve` and `/api/folder` on Vercel Singapore (`sin1`) with `jsToken` and folder caching.
- Rotates requests through a multi-cookie failover pool with cooldowns, fronted by rate limiting and optional Cloudflare Turnstile.
- Serves media and ZIP folder archives through an HMAC-signed proxy with SSRF guards, using 302 pre-signed CDN playback and a 2 MB chunked relay fallback.

**Bonus Android Module**
- [**CameraSwitchPatch**](https://github.com/Rifgz24/CameraSwitchPatch): Kotlin and Gradle (`build.gradle.kts`) Android module for camera switch patching.

**Toolbelt**

| Domain | Stack Used Across Shipped Repos |
| --- | --- |
| **Web Apps** | TypeScript, JavaScript, Next.js 15, React, Vite, Tailwind CSS, HTML5, CSS3, PWA |
| **Mobile & Android** | Capacitor, Kotlin, Gradle (`build.gradle.kts`) |
| **Shipping & Tooling** | Node.js, Vercel (`sin1`), Git, GitHub Actions |

</details>

<br />

## Socials and Co-op

<p align="center">
  <a href="https://instagram.com/rifgz.ae"><img src="./assets/soc-instagram.svg" alt="Instagram @rifgz.ae" width="166" height="58" /></a>
  <a href="https://tiktok.com/@rifgz_"><img src="./assets/soc-tiktok.svg" alt="TikTok @rifgz_" width="166" height="58" /></a>
  <a href="#direct-handles"><img src="./assets/soc-discord.svg" alt="Discord handle rifgggzzz_" width="166" height="58" /></a>
  <a href="https://t.me/lumiii01"><img src="./assets/soc-telegram.svg" alt="Telegram @lumiii01" width="166" height="58" /></a>
  <a href="mailto:zorifki24@gmail.com"><img src="./assets/soc-email.svg" alt="Email zorifki24@gmail.com" width="166" height="58" /></a>
</p>

### Direct Handles

```text
Discord   : rifgggzzz_
Instagram : https://instagram.com/rifgz.ae
TikTok    : https://tiktok.com/@rifgz_
Telegram  : https://t.me/lumiii01
Email     : zorifki24@gmail.com
```

<details>
<summary><strong>Drop a note in the Guestbook (GitHub Discussions)</strong></summary>

<br />

Have a question about any repo or want to say hi? Start a thread directly in [Rifgz24/Rifgz24 Discussions](https://github.com/Rifgz24/Rifgz24/discussions/new?category=q-a&title=Hi+rifgzAe!).

</details>

<br />

## Arcade Scoreboard

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/contrib-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/contrib-light.svg" />
    <img src="./assets/contrib-light.svg" alt="Verified 12-month GitHub contribution scoreboard for Rifgz24" width="860" height="204" />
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
<summary><strong>How this profile is wired</strong></summary>

<br />

- Custom dual-theme SVGs switch cleanly between GitHub Light and Dark mode via native `&lt;picture&gt;` media queries.
- Recent repository rows sync via [`.github/scripts/update-activity.mjs`](./.github/scripts/update-activity.mjs); optional daily GitHub Actions workflows live in [`docs/workflows/`](./docs/workflows/).

</details>
