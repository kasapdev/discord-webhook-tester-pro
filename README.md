# Discord Webhook Tester Pro

[![CI](https://github.com/kasapdev/discord-webhook-tester-pro/actions/workflows/ci.yml/badge.svg)](https://github.com/kasapdev/discord-webhook-tester-pro/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) ![Vanilla JS](https://img.shields.io/badge/Vanilla-JS-F7DF1E?logo=javascript&logoColor=black)

Visually build and send-test Discord webhook messages and embeds with a live Discord-styled preview.

> A premium, zero-dependency webhook workbench. Fill in a message, build a rich embed field-by-field, watch it render exactly like Discord will, then fire a real test send straight from your browser — no backend, no proxy, nothing installed.

## Overview

Discord Webhook Tester Pro is part of the **Web Utility Suite**. It runs entirely in the browser with no build step, no frameworks, and no server component of its own — open `index.html` from disk and it works. The one deliberate exception to "fully offline" is the **Send Test** action: it performs a direct `fetch()` from your browser straight to the Discord webhook URL you supply. That's Discord's own public, browser-CORS-friendly webhook API — a real send, not a simulation.

## Features

- **Webhook URL field** — masked like a password by default, with an eye toggle to reveal it, loose validation against Discord's webhook URL pattern, and a live hint. Stored only in your browser's `localStorage`.
- **Message content** with a live character counter (clamped at Discord's 2000-char limit, warns near the ceiling).
- **Username & avatar overrides** for the webhook's `username`/`avatar_url` fields.
- **Full embed builder** — title (with optional link URL), description, a synced color picker + hex input, author name/icon, footer text/icon, large image, thumbnail, and a timestamp toggle.
- **Repeatable embed fields** — add/remove name/value rows with an inline toggle, rendered in a responsive grid that mimics Discord's actual field layout.
- **Live Discord-styled preview** — a pixel-close recreation of Discord's own message/embed rendering (dark panel, colored accent bar, author row, field grid, image, footer) so you know exactly what will land in the channel.
- **Raw JSON payload view** with one-click copy — the payload is built to omit empty/unset fields entirely, so you never send a stray empty `embeds` or `fields` array.
- **Send Test** — a real POST straight to Discord. Success (`204`) shows a confirmation with a timestamp; errors surface Discord's actual HTTP status and JSON error message; network/CORS failures are reported clearly too.
- **Auto-persist** — the entire form, including your webhook URL, is saved to `localStorage` and restored on return.
- **Dark & light themes**, fully responsive, accessible, and keyboard-driven.

## Installation

No dependencies, no build step.

```bash
git clone https://github.com/kasapdev/discord-webhook-tester-pro.git
cd discord-webhook-tester-pro
```

Then simply open `index.html` in any modern browser (double-click it, or `file://` it). That's it.

## Usage

1. Paste your Discord webhook URL — use the eye icon to reveal/hide it while checking it's correct.
2. Write your message **content**, optionally override the **username**/**avatar**, and fill in the **embed builder** (title, description, color, author, footer, image, thumbnail, fields, timestamp).
3. Watch the **Preview** panel update live — it renders exactly like Discord will.
4. Check the **Raw JSON payload** below the preview, or click **Copy JSON** to grab it.
5. Click **Send Test** (or <kbd>Ctrl/⌘</kbd>+<kbd>Enter</kbd>) to POST it straight to Discord. A success or error status appears immediately, with Discord's own error message surfaced on failure.

## Privacy

Your webhook URL and message data are stored **only** in your browser's `localStorage`, on your own machine. The only network request this tool ever makes is the one you explicitly trigger with **Send Test** — a direct POST from your browser to the Discord webhook URL you provided. Nothing passes through any other server, and nothing is tracked or logged.

## Keyboard Shortcuts

| Action               | Shortcut                       |
| -------------------- | ------------------------------ |
| Send test message    | <kbd>Ctrl/⌘</kbd> + <kbd>Enter</kbd> |
| Copy JSON payload     | <kbd>Ctrl/⌘</kbd> + <kbd>C</kbd> |
| Show shortcuts help  | <kbd>?</kbd>                    |
| Close dialog         | <kbd>Esc</kbd>                  |

## Screenshots

> _Screenshots coming soon._

## Roadmap

- [ ] Support multiple embeds per message
- [ ] Save & switch between named webhook presets
- [ ] Import/export a payload as `.json`
- [ ] Mention/role picker helper for `content`
- [ ] Embed field drag-to-reorder

## License

MIT Licensed. Part of the [Web Utility Suite](https://github.com/kasapdev/web-utility-suite).

---

## Part of the kasapdev Tools Suite

One of 45+ zero-dependency vanilla JS tools, all free and open source — [see the full list](https://github.com/kasapdev/kasapdev).
