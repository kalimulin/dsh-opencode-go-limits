# OpenCode Go limits

A DSH bundle that shows how much of one OpenCode Go subscription allowance is used.

## Install

This repository is a DSH bundle: `package.json` declares the bundle patch, the Host half (`index.js`) serves the usage data, and the browser half (`client.js`) renders the chip.

1. Clone the repository anywhere on disk.
2. Install the directory into a DSH profile: **Settings → Plugins → Add plugin**, pick the cloned directory, or from the CLI `dsh plugin --profile <profile> add <path>`.
3. Make sure the `opencode-go` model route is configured (its `apiKeyEnv` reference, `OPENCODE_GO_API_KEY`, is what the plugin resolves), then reload the Web GUI.

Tested with DeepSeek Harness `0.2.2-rc.5`.

## What it does

- **Composer chip.** A compact `Go` chip in the composer readings row — the line directly below the message input, beside the session statistics and context meter — lists the three Go meters: 5-hour (`5 ч`), weekly (`нед.`) and monthly (`мес.`) used percentages. Percent colour follows the meter state: green below 75%, amber from 75%, red from 90% or as soon as the endpoint reports `rate-limited`.
- **Details panel.** Clicking the chip opens an anchored panel above it with the exact percentage of each meter, whether a limit is reached, and each reset time formatted in the browser's local time. A refresh button re-reads the endpoint immediately; the chip otherwise refreshes once a minute while the page is visible. Escape or a click outside closes the panel, and the close button returns focus to the chip.
- **Agent tool.** `opencode_go_limits` returns the same meters to the model, so asking "what are my OpenCode Go limits?" in chat works without the panel.

The chip renders with the session composer. On the blank new-session home, this readings row is not rendered by the host, so the chip appears once a session has a composer row.

When a refresh fails, the last good readings stay visible and the panel marks them `not refreshed` / `не обновлено` instead of replacing them with an error.

## Where the data comes from

The Host half calls `https://opencode.ai/inference/go/v1/usage` with the credential reference `OPENCODE_GO_API_KEY` — the same reference the `opencode-go` model route in this profile uses (`apiKeyEnv` in the model-provider configuration). The key is resolved per request through the DSH credential seam (falling back to the process environment), and it never enters the page: the browser reads one same-origin JSON resource, `GET /opencode-go-limits/usage`, served by this plugin.

The endpoint returns one meter per limit:

```json
{
  "usage": {
    "rolling": { "status": "ok", "percent": 30, "resetsAt": "2026-11-21T15:00:00.000Z" },
    "weekly": { "status": "rate-limited", "percent": 100, "resetsAt": "2026-11-23T00:00:00.000Z" },
    "monthly": { "status": "ok", "percent": 50, "resetsAt": "2026-12-01T00:00:00.000Z" }
  }
}
```

## Configuration

None. The bundle uses the fixed credential reference and endpoint above; change the reference in `index.js` only if the model route is renamed.

## Requirements and limitations

- The plugin needs an active Go, Go Plus or Go Teams subscription. Without one the endpoint answers HTTP 403 `EntitlementError`, and the panel shows `Limits unavailable` with the upstream message.
- Without a resolvable `OPENCODE_GO_API_KEY` the panel says no key was found and names the reference. The model route reports the same condition as `MISSING_CREDENTIAL`.
- Each request leaves this machine to `opencode.ai`; nothing else is sent. Responses are cached for 20 seconds so a refresh or a second tab does not double the traffic.
- The chip polls only while a page is open and the plugin is enabled. Turning the plugin off removes the chip, the route and the tool.
- The HTTP resource has no authentication of its own; it is reachable by anything that can reach the DSH web listener. It exposes the three percentages and reset times, never the key. Keep the listener on loopback, as the shipped profiles do.
