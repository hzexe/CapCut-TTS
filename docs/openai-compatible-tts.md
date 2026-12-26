# OpenAI-compatible TTS

This fork exposes two independent OpenAI-style speech endpoints. Existing CapCut routes remain available.

## Endpoints

| Backend | Endpoint | Account requirement |
| --- | --- | --- |
| Legacy WebSocket (v1) | `POST /v1/audio/speech` | No CapCut account |
| Web Session (v2) | `POST /v2/audio/speech` | `CAPCUT_EMAIL` and `CAPCUT_PASSWORD` (or `CAPCUT_COOKIE`), optional |

### v1-only (anonymous) mode

CapCut credentials are optional. When `CAPCUT_COOKIE`, `CAPCUT_EMAIL` and `CAPCUT_PASSWORD` are all unset there is no account mode:

- The server starts normally; only v1 (anonymous Legacy) is active.
- The v2 session warmup / background refresh task is skipped, no login is attempted, and no `capcut-session.json` cookie store is created.
- All v2 routes (`/v2/speakers`, `/v2/synthesize`, `/v2/audio/speech`, …) fail fast with HTTP 503 and the message `CapCut account credentials are not configured; use /v1 endpoints`.
- All v1 routes (`GET /v1/models`, `GET /v1/synthesize`, `POST /v1/audio/speech`) work unchanged.

Both endpoints accept an OpenAI-style JSON body:

```json
{
  "model": "tts-1",
  "input": "Hello from CapCut TTS.",
  "voice": "0",
  "speed": 1.0,
  "response_format": "mp3"
}
```

- `model`: required non-empty string. It is accepted for client compatibility; the URL selects the backend.
- `input`: required text to synthesize.
- `voice`: optional voice selector. v1 accepts an index (`0`–`24`), a Legacy voice ID from `GET /v1/models`, or a language alias (`zh`, `zh-CN`, `ja`, `en`, …). v2 accepts an ID/name from `GET /v2/speakers` or a language alias. When omitted (or `auto`/`default`), Chinese text automatically selects a Chinese voice on v1; otherwise the first available voice is used.
- `speed`: optional multiplier from `0.25` to `2.0`, default `1.0`.
- `response_format`: currently only `mp3` is supported. Other formats are rejected rather than mislabeled or silently transcoded.
- `stream`: optional boolean extension. Set `true` to stream the MP3 response; default is `false`.

Both routes return raw MP3 bytes with `Content-Type: audio/mpeg`. The Legacy backend's old routes previously labelled MPEG audio as `audio/wav`; those existing responses now use the correct `audio/mpeg` content type too.

## Chinese (Mandarin) support

- **v1 (`POST /v1/audio/speech`) fully supports Chinese.** Indices `16`–`24` of `GET /v1/models` are Mandarin voices verified against the Legacy WebSocket:

  | Index | Voice ID | Name |
  | --- | --- | --- |
  | 16 | `BV700_streaming` | 灿灿 (default Chinese voice) |
  | 17 | `BV001_streaming` | 通用女声 |
  | 18 | `BV002_streaming` | 通用男声 |
  | 19 | `BV004_streaming` | 开朗青年 |
  | 20 | `BV005_streaming` | 活泼女声 |
  | 21 | `BV405_streaming` | 甜美小源 |
  | 22 | `BV064_streaming` | 小萝莉 |
  | 23 | `BV102_streaming` | 儒雅青年 |
  | 24 | `BV011_streaming` | 新闻女声 |

  When `voice` is omitted and `input` contains Chinese characters, index `16` is used automatically; English-only text keeps index `0`. Passing `voice: "zh-CN"` (or `zh`, `中文`, `mandarin`) also resolves to the Chinese default voice. Indices `0`–`15` stay unchanged (Japanese voices).
- **v2 (`POST /v2/audio/speech`) depends on the account's CapCut Web voice catalog.** With a US account the live catalog returned no Chinese voices (only `en`/`es`/`id`/`jp`/`ru`), so Chinese text falls back to the default voice (a warning is logged) and `voice: "zh-CN"` returns HTTP 400. For reliable Chinese output use the v1 endpoint, or use a CapCut account whose `GET /v2/speakers` catalog includes Chinese (`language` starting with `zh`). The missing Chinese voices are bound to the account's store region, not the endpoint country: with the same US account, switching the edit API host to `edit-api-sg.capcut.com` only added 3 more English voices and changing `region` / `store-country-code` / `language` parameters only localised voice titles (e.g. `Bestie` → 闺蜜).

Text chunking (`splitTtsText`) already splits on Chinese punctuation (`。！？；，：、`) for long input.

## API key

Set `OPENAI_API_KEY` on the server to require `Authorization: Bearer <key>` on both OpenAI-compatible speech routes. If unset, these two routes are unauthenticated, matching the existing project's default deployment model. Do not expose an unauthenticated instance to the public internet; use a strong key or protect it behind a trusted reverse proxy.

## OpenMAIC configuration

Create one provider per backend, with the server origin as the base URL and the matching path prefix:

- Legacy: base URL `http://HOST:8080/v1`, endpoint resolves to `/audio/speech`.
- Web Session: base URL `http://HOST:8080/v2`, endpoint resolves to `/audio/speech`.

Use the same `OPENAI_API_KEY` value as the provider API key when server-side key protection is enabled. The `voice` field must use a CapCut voice index/ID, not OpenAI's built-in names such as `alloy` or `nova`. CapCut does not currently expose OpenAI's `instructions` voice-direction feature.

## v2 authentication

### Default: email/password login (auto refresh)

v2 logs in through `https://login.us.capcut.com/passport/web/email/login/`. CapCut expects
the full web-login query string (`aid`, `account_sdk_source`, `sdk_version`, `language`,
`verifyFp`, `timezone_name`, `webid`, `browser_*`, `cookie_enabled`, `screen_height`,
`screen_width`) and the body `mix_mode=1&email=<XOR5-hex>&password=<XOR5-hex>&fixed_mix_mode=1`.
Omitting those query parameters makes CapCut answer `account does not exist` (code 1011)
even for a valid account. The client now sends all of them.

Set credentials in `.env`:

```dotenv
CAPCUT_EMAIL=you@example.com
CAPCUT_PASSWORD=your-password
```

Session cookies from the login are cached in `capcut-session.json` and reused. The login
response currently sets `sid_guard` with a 60-day max-age, so the session is long-lived; in
addition a background task checks `sid_guard` every `SESSION_REFRESH_INTERVAL_MINUTES`
(default 10 minutes) and proactively re-logs in when less than ~30 minutes remain, and any
request that hits a session-expired error triggers one immediate re-login + retry. No
manual cookie refresh is needed.

### Optional: `CAPCUT_COOKIE` (browser session)

If you would rather import a session that already exists in your browser:

1. Log in at `https://www.capcut.com/` in Chrome/Edge.
2. Open DevTools → Network, reload the page and pick a request to `www.capcut.com`.
3. Copy the request's `cookie` header value.
4. Put it into `.env` as a single line:

```dotenv
CAPCUT_COOKIE=sessionid=...; sessionid_ss=...; sid_tt=...; ...
CAPCUT_VERIFY_FP=<the `verifyFp` query parameter value>
```

When `CAPCUT_COOKIE` is set it is tried first; if it has expired and `CAPCUT_EMAIL` /
`CAPCUT_PASSWORD` are also present, the service falls back to email/password login.

Notes from a verified US browser session:

- For US accounts the editor API host is `https://web-edit.us.capcut.com` (now the default
  for `CAPCUT_EDIT_API_URL`); using `edit-api-sg.capcut.com` makes the workspace call fail
  with `check login error` even though `account info` succeeds.
- `CAPCUT_DEVICE_ID` does not need to be set manually: the device id can come from
  `_tea_web_id` / browser cookies, or is generated on first login.
- Verified: email/password auto login → `GET /v2/speakers` returned the real catalog
  (76 voices) and `POST /v2/audio/speech` returned HTTP 200 `audio/mpeg` MP3 audio in both
  English and Chinese.

### Filtering voices by language

Set `CAPCUT_VOICE_LANGUAGES` in `.env` to hide voices of other languages from the listings and selection:

```dotenv
CAPCUT_VOICE_LANGUAGES=zh
```

- `GET /v1/models` then returns only the 9 Mandarin Legacy voices (their original `type` indices / IDs are unchanged).
- `POST /v1/audio/speech` rejects a filtered-out voice with HTTP 400 and auto-selects only from the allowed voices.
- `GET /v2/speakers` and `POST /v2/audio/speech` consider only allowed voices. With a US account (no Chinese voices in its catalog) v2 then has no usable voices and returns HTTP 503 with a hint to use v1 or adjust the filter.
- Comma/space separated values such as `zh,ja` are accepted; unset or empty means no filter.
