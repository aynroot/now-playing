# Research 01: Spotify Web API capabilities for the POC

Date researched: 2026-12-06. Sources: developer.spotify.com only. Pages were read through a fetch tool that summarises them, so quotes are as relayed by that tool, not raw HTML. Sections marked VERIFIED are stated on a cited page. Sections marked UNCERTAIN are not stated, or are my inference.

## Bottom line

A personal Premium developer-mode app can do everything the POC needs, with no backend: read playback state, read the queue, read a playlist name, and send play/pause/next/previous. The main risks are (a) the 2024 restriction on Spotify-owned and algorithmic playlists, (b) the redirect URI rules for use from an iPad, and (c) the unquantified dev-mode quota. See "Risks and open items".

## 1. Playback state (VERIFIED)

`GET https://api.spotify.com/v1/me/player`, scope `user-read-playback-state`.
Source: https://developer.spotify.com/documentation/web-api/reference/get-information-about-the-users-current-playback

- Response fields: `device` (`id` nullable, `is_active`, `is_private_session`, `is_restricted`, `name`, `type`, `volume_percent`, `supports_volume`), `repeat_state`, `shuffle_state`, `context` (nullable: `type`, `href`, `external_urls.spotify`, `uri`), `timestamp`, `progress_ms`, `is_playing`, `item` (track or episode, nullable), `currently_playing_type` (`track`, `episode`, `ad`, `unknown`), `actions`.
- Status codes listed: 200, 204, 401, 403, 429. The page does not describe them. The usual meaning of 204 is "nothing playing / no active device", but the page does not say so (UNCERTAIN, see section 9).
- `additional_types` defaults to `track`. Pass `additional_types=track,episode` to receive podcast episodes. The docs say this parameter may be deprecated, so check `item.type`.
- Several track fields are deprecated: `preview_url`, `popularity`, `available_markets`, `linked_from`.
- `device.id` is not guaranteed to be persistent. Cached IDs should be refetched periodically.
- Policy notes on the page: no commercial streaming integrations, no synchronising Spotify content with visual media, no broadcasting.

## 2. Devices and the WiiM (VERIFIED, then UNCERTAIN)

`GET /me/player/devices`, scope `user-read-playback-state`.
Source: https://developer.spotify.com/documentation/web-api/reference/get-a-users-available-devices

- It lists Spotify Connect devices. The docs say "some device models are not supported and won't appear". `is_restricted: true` means the device does not accept Web API commands.
- UNCERTAIN: whether the WiiM appears in the list and accepts commands is not documented. It must be tested on the real device. The playback-state `device.is_restricted` field is the runtime check.

## 3. Queue read (VERIFIED)

`GET https://api.spotify.com/v1/me/player/queue`. Scopes listed: `user-read-currently-playing` and `user-read-playback-state`.
Source: https://developer.spotify.com/documentation/web-api/reference/get-queue

- Response: `currently_playing` (nullable) and `queue` (array of track or episode objects, may be empty).
- A maximum queue length is not stated on the page.
- The Feb 2026 changelog confirms Get Queue and Add Item to Queue remain available (see section 8).
- UNCERTAIN: whether the queue includes upcoming tracks from the context (playlist) as well as manually queued items. The page does not say. Test it.

## 4. Playlist name from the context URI (VERIFIED, with a caveat)

The context URI comes from `context.uri` in playback state (section 1). Take the ID after `spotify:playlist:` and call `GET /playlists/{playlist_id}`. The `fields` query parameter can limit the response (for example `fields=name`).
Source: https://developer.spotify.com/documentation/web-api/reference/get-playlist

- `name` is a documented string field.
- After the Feb 2026 change, the `items` (tracks) field is only returned for playlists the user owns or collaborates on. For others the response is metadata only. The POC wants only the name, so this is fine.
- Source for the above: https://developer.spotify.com/documentation/web-api/references/changes/february-2026
- Caveat (VERIFIED restriction, UNCERTAIN effect): the 27 Nov 2024 announcement lists "Algorithmic and Spotify-owned editorial playlists" among restricted functionality for new and existing development-mode apps. The article does not say what error is returned or whether a name lookup is blocked. Source: https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api. Test with a Spotify-owned playlist (for example Discover Weekly or a "This Is ..." playlist). The fallback is to show the `context.type` (playlist, album, artist) and the track's album name, or "Spotify playlist".
- Context types other than `playlist` (`album`, `artist`, `show`) are returned in `context.type`. Name lookup for those would need other endpoints. Note that the Feb 2026 change removed batch "Get Several" endpoints, but single `GET /albums/{id}` and `GET /artists/{id}` remain.
- No scope is listed on the Get Playlist page. UNCERTAIN whether a private or collaborative playlist name needs `playlist-read-private` / `playlist-read-collaborative`. The scopes page lists those for the user-playlist listing endpoints only (https://developer.spotify.com/documentation/web-api/concepts/scopes). Cheap to include both scopes anyway.

## 5. Controls (VERIFIED)

All need Premium (the page says "only works for users who have Spotify Premium") and scope `user-modify-playback-state`. All take an optional `device_id` query parameter. If omitted, the currently active device is targeted. They return 204 on success. The docs say execution order is not guaranteed across Player endpoints.

| Action | Request | Source |
|---|---|---|
| Play/resume | `PUT /me/player/play` (optional body: `context_uri`, `uris`, `offset`, `position_ms`) | https://developer.spotify.com/documentation/web-api/reference/start-a-users-playback |
| Pause | `PUT /me/player/pause` | https://developer.spotify.com/documentation/web-api/reference/pause-a-users-playback |
| Next | `POST /me/player/next` | https://developer.spotify.com/documentation/web-api/reference/skip-users-playback-to-next-track |
| Previous | `POST /me/player/previous` | https://developer.spotify.com/documentation/web-api/reference/skip-users-playback-to-previous-track |
| Transfer | `PUT /me/player`, body `device_ids: [one id]`, optional `play` | https://developer.spotify.com/documentation/web-api/reference/transfer-a-users-playback |

- Transfer accepts exactly one device ID. More than one returns 400.
- The `actions` object in playback state (`pausing`, `resuming`, `skipping_next`, `skipping_prev`, and others) tells the client which controls are currently allowed, so buttons can be disabled.
- The Feb 2026 changelog says no player endpoints were removed or changed.
- UNCERTAIN: whether a device-transfer step is needed. Per the docs, commands go to the active device when `device_id` is omitted. Since the phone starts playback on the WiiM, the WiiM should be the active device. This needs testing. Passing the WiiM's `device.id` explicitly is the safer option.

## 6. Scopes needed (VERIFIED)

Source: https://developer.spotify.com/documentation/web-api/concepts/scopes

- `user-read-playback-state`: playback state, devices, queue
- `user-read-currently-playing`: queue (listed on the Get Queue page)
- `user-modify-playback-state`: pause, next, previous, play, transfer
- Optional: `playlist-read-private`, `playlist-read-collaborative` (see section 4)

## 7. Auth: PKCE, redirect URIs, iPad (VERIFIED, with inference)

PKCE flow. Source: https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow

- Recommended for "single page web apps, or any other type of application where the client secret can't be safely stored".
- The code verifier must be 43 to 128 characters. The challenge is the base64url SHA-256 hash.
- Authorize request: `GET https://accounts.spotify.com/authorize` with `client_id`, `response_type=code`, `redirect_uri`, `code_challenge_method=S256`, `code_challenge`, optional `state`, `scope`.
- Token request: `POST https://accounts.spotify.com/api/token` (form-encoded) with `grant_type`, `code`, `redirect_uri`, `client_id`, `code_verifier`.
- The docs example calls the token endpoint from browser `fetch`, but the page makes no statement about CORS (UNCERTAIN, though browser PKCE apps are the documented use case).

Refresh. Source: https://developer.spotify.com/documentation/web-api/tutorials/refreshing-tokens

- `POST /api/token` with `grant_type=refresh_token`, `refresh_token`, `client_id`. No client secret is needed.
- The access token lasts 1 hour. The refresh token lasts 6 months from authorisation, and refreshing does not extend it. A response may or may not include a new refresh token, so keep the old one if none is returned.
- `invalid_grant` means re-authorise.
- Implication for the always-on dashboard: the user must sign in again at least every 6 months.

Redirect URI rules. Source: https://developer.spotify.com/documentation/web-api/concepts/redirect_uri

- HTTPS is required, except for loopback addresses, where HTTP is allowed.
- Loopback must use IP literals (`http://127.0.0.1:PORT`, `http://[::1]:PORT`). `localhost` is NOT allowed.
- The registered URI must match exactly, except that loopback URIs may omit the port.
- Enforced for new apps from 9 Apr 2025. All clients were expected to migrate by Nov 2025.
- Migration guide for insecure redirect URIs (listed in the docs, not read in full): https://developer.spotify.com/documentation/web-api/tutorials/migration-implicit-auth-code covers the older Implicit Grant flow, which is deprecated, so use PKCE.

iPad inference (UNCERTAIN, derived from the rules above, not stated by Spotify): a loopback URI on an iPad points at the iPad itself, so it cannot reach a dev machine or a hosted page. The practical route is the SPA hosted at an HTTPS URL (for example GitHub Pages), with that exact HTTPS URL registered as the redirect URI. Whether the flow works in a home-screen web app (standalone mode, which can lose session storage when the OAuth redirect leaves the app) is not covered by Spotify docs. Test it. Store the PKCE verifier and tokens in localStorage.

## 8. Developer-mode restrictions (VERIFIED)

Quota modes. Source: https://developer.spotify.com/documentation/web-api/concepts/quota-modes

- Up to 5 authenticated users per app. Each user must be added through Users Management, or requests return 403.
- The app owner must have Premium for the app to work.
- Endpoints are grouped into shared quota buckets across all dev-mode apps under one developer account. Exceeding them returns 429 with reason `QUOTA_EXCEEDED`. The page gives no numeric limits and says they are subject to change.
- Extended quota is only for organisations (from 15 May 2025) with criteria such as 250k MAU. It is not relevant to a personal POC.

Feb 2026 changes. Sources: https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security, https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide, https://developer.spotify.com/documentation/web-api/references/changes/february-2026

- New dev-mode apps got the new restrictions on 11 Feb 2026. Existing apps got the Premium requirement, 5-user cap and Client ID limit on 9 Mar 2026.
- The blog says the endpoint-access cuts for existing integrations were postponed, with no new date given. Whether that has since been enforced is UNCERTAIN. The player and queue endpoints are not on the removed list either way.
- Removed (relevant parts): batch "Get Several" endpoints, browse endpoints, Get User's Profile, `/playlists/{id}/tracks` (replaced by `/items`). Search `limit` max is now 10.
- `GET /me` no longer returns `product` (and `country`, `email` and others). The POC cannot check Premium status through `/me`. Premium is inferred from the controls working.
- Playback, queue and Get Playlist (metadata) remain available.

Later changelogs:

- March 2026: `external_ids` reinstated. https://developer.spotify.com/documentation/web-api/references/changes/march-2026
- May 2026: `account_id` added to the user object. https://developer.spotify.com/documentation/web-api/references/changes/may-2026
- July 2026: Client ID limit raised from 1 to 25. Quotas are now counted per developer account. The 429 body includes `QUOTA_EXCEEDED`. https://developer.spotify.com/documentation/web-api/references/changes/july-2026
- I did not find any change dated after July 2026 in the changelog pages I read. I did not read the main changelog index page (the URL I tried returned 404), so later entries may exist (UNCERTAIN).

## 9. Rate limits and polling

Rate limits. Source: https://developer.spotify.com/documentation/web-api/concepts/rate-limits

- VERIFIED: the limit is calculated over a rolling 30-second window. It varies by mode (dev mode is lower than extended). The 429 response usually includes a `Retry-After` header (seconds). No numeric limit is published.
- Dev-mode quotas are separate from rate limits (see section 8).

Polling. Source: https://developer.spotify.com/documentation/web-api/concepts/api-calls

- No webhook, push or subscription mechanism appears anywhere in the Web API docs I read. This is absence of evidence (UNCERTAIN), not an explicit statement, so "polling is the only option" is an inference. The Web Playback SDK is for making the browser itself a player, which is not this use case, and I did not research it.
- The docs do not give a recommended polling interval (UNCERTAIN). I found no explicit guidance.
- Useful documented tools: respect cache-control headers. Use ETag with `If-None-Match` to get 304 responses. It is not documented whether `/me/player` returns an ETag (UNCERTAIN). Back off on 429 using `Retry-After`.
- Design hints from the data: `timestamp` and `progress_ms` let the client interpolate the progress bar locally between polls. Poll `/me/player` and `/me/player/queue` on a modest interval, fetch the playlist name only when `context.uri` changes (cache by URI), and pause polling when the page is hidden. These are my suggestions, not Spotify guidance. The right interval should be set by measuring 429s against the real quota.

## Risks and open items (all need a hands-on test)

1. Does the WiiM appear in `/me/player/devices`, report as active, and accept controls (`is_restricted`)?
2. Are Spotify-owned and algorithmic playlists blocked for the name lookup (2024 restriction)? Choose the fallback label.
3. Does the queue include context tracks, or only manually queued ones?
4. Does PKCE sign-in work from an iPad Safari tab and a home-screen web app, with a hosted HTTPS redirect URI?
5. Real dev-mode quota under a polling interval of a few seconds. Unknown numeric limits.
6. Whether the postponed endpoint-access changes (Feb 2026) have since been applied. The needed endpoints were not on the removal list.
7. Refresh token expires after 6 months, so the dashboard needs a re-login path.
