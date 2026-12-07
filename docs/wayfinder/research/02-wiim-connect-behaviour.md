---
label: wayfinder:research-findings
ticket: ../tickets/02-wiim-connect-behaviour.md
researched: 2026-12-06
---
# WiiM as a Spotify Connect target vs the Spotify Web API

## Bottom line

No official WiiM or Spotify document says whether a WiiM appears in `GET /me/player/devices`, is reported as the active device, or accepts Web API commands. I found no WiiM-specific confirmation either way, including from the community. The key facts (device visible, `is_restricted`, progress, queue, control) can only be settled by a live test against the user's own WiiM. The POC spec should treat this as a first-run validation step with a graceful fallback. It should not assume success.

## Verified (official docs)

WiiM:
- Nearly all WiiM devices support Spotify Connect. The exceptions are WiiM Sub Pro and WiiM Vibelink Amp. Playback is started by picking the WiiM from the device icon in the Spotify app, with the phone and WiiM on the same network. Play/pause, skip, previous and repeat/shuffle are controlled from the Spotify app. Source: https://faq.wiimhome.com/en/support/solutions/articles/72000586437-spotify-on-wiim
- "If playback is paused for more than 10 minutes, you may need to reconnect." That is WiiM's own wording for the idle behaviour. Same source.
- WiiM's page does not mention Premium, volume, or the Web API.
- WiiM's "device not found" troubleshooting covers Local Network permission for the Spotify app, a device restart, the same Wi-Fi network, and app and firmware updates. It says nothing about the Web API. Source: https://faq.wiimhome.com/en/support/solutions/articles/72000644906-troubleshooting-could-not-find-devices-on-spotify-connect

Spotify Web API (all on developer.spotify.com/documentation/web-api/reference/):
- `GET /me/player/devices` (scope `user-read-playback-state`) returns `id` (nullable, "mostly persistent" but not guaranteed), `is_active`, `is_restricted`, `name`, `type`, `volume_percent` (nullable) and `supports_volume`. If `is_restricted` is true, the device accepts no Web API commands. The page also says some device models are not supported and will not appear. Source: https://developer.spotify.com/documentation/web-api/reference/get-a-users-available-devices
- `GET /me/player` returns `device`, `progress_ms` (nullable), `context` (nullable, with no explanation of when), `item` (nullable), `actions` and `currently_playing_type`. Source: https://developer.spotify.com/documentation/web-api/reference/get-information-about-the-users-current-playback
- `GET /me/player/queue` returns `currently_playing` (nullable) and `queue` (may be empty). Scopes are `user-read-currently-playing` and `user-read-playback-state`. Source: https://developer.spotify.com/documentation/web-api/reference/get-queue
- Pause, volume and transfer all require Premium and the `user-modify-playback-state` scope. `device_id` is optional and defaults to the active device. Execution order is not guaranteed across Player endpoints. Transfer accepts only one device id; `play: true` forces playback to start. Sources: https://developer.spotify.com/documentation/web-api/reference/pause-a-users-playback , https://developer.spotify.com/documentation/web-api/reference/set-volume-for-users-playback , https://developer.spotify.com/documentation/web-api/reference/transfer-a-users-playback
- The docs do not describe what a volume call does on a device with `supports_volume: false`.
- Dev-mode changes (Feb 2026): Premium is required, and there are limits on users and Client IDs. The migration guide lists no Player endpoint or playback-object field as removed. The July 2026 changelog has no Player changes, and quotas are now per developer account. Sources: https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide , https://developer.spotify.com/documentation/web-api/references/changes/july-2026
- Playlist caveat from the same guide: playlist `items` are only returned for playlists the user owns or collaborates on. This is irrelevant to showing the playlist name, but it matters if the spec ever wants track lists. Resolving the context URI to a name uses a playlist-details call, and I did not verify that the name remains readable for non-owned playlists.

## Credible but not official (labelled)

- Spotify staff (community forum) said "not all devices are supported by the /player endpoints at this time", with Sonos as the example. It is Spotify-side and shows that Connect-visible in the phone app does not imply Web-API-visible. Source: https://community.spotify.com/t5/Spotify-for-Developers/Spotify-Connect-Devices-WEB-API/td-p/5005888
- Unverified, from a WiiM forum: a WiiM may appear as Spotify Connect only for some Spotify accounts, with WiiM support saying devices are "tied" to accounts. Source: https://forum.wiimhome.com/threads/spotify-connect-limitation.4984
- Unverified, from a WiiM forum: with Google Cast enabled, a Pro Plus appeared only as a Chromecast device in Spotify for Android. Source: https://forum.wiimhome.com/threads/wiim-pro-plus-will-only-show-up-as-a-chromecast-device-in-spotify-for-android.8085/
- Unverified, from Spotify community threads: `/me/player/devices` often returns an empty or stale list until a Spotify app is opened and the device menu is touched. Idle Connect devices drop out of the list. Example thread: https://community.spotify.com/t5/Spotify-for-Developers/v1-me-player-devices-returns-empty-array/m-p/5319461/highlight/true

## Answers to the ticket's questions

| Question | Status |
|---|---|
| WiiM appears in the devices list when started from the phone | Unknown for WiiM. Spotify says only some models are listed. Test needed. |
| WiiM is the active device in `/me/player` | Unknown. Plausible if it is listed, since the API reports the active Connect device, but there is no WiiM source. |
| Progress, queue and context accurate | Unknown for WiiM. The docs define the fields and say nothing about hardware-specific accuracy. `context` and `item` can be null, so the UI must handle that. Poll and interpolate `progress_ms`, and verify drift. |
| Pause and next work | Unknown. They work if `is_restricted` is false, and are guaranteed not to work if it is true. Premium is required (the user has it). |
| Idle device drops out | WiiM documents reconnecting after more than 10 minutes paused (verified). Whether it drops from the API list is unverified, but the community reports idle drop-outs generally. |
| Volume restrictions | Check `supports_volume`. The docs do not say what happens when it is false. |
| Does control need a device-transfer step? | Not established. Transfer with a single `device_id` and `play: true` is the documented fallback if there is no active device. Never pass multiple ids. |

## Suggested validation (one-off, manual, before building)

With a token carrying `user-read-playback-state`, `user-read-currently-playing` and `user-modify-playback-state`:
1. Start playback on the WiiM from the phone. Call `GET /me/player/devices` and `GET /me/player`. Record `is_active`, `is_restricted`, `supports_volume`, `progress_ms`, `context` and `item`.
2. Call `GET /me/player/queue`, then `PUT /me/player/pause` and `POST /me/player/next` with no `device_id`.
3. Pause for more than 10 minutes and re-poll to see whether the device drops out of the list or returns 204 or empty.

## Gaps

I could not fetch Spotify's Connect concepts page (the URL returned 404). I did not find Spotify's "devices not appearing" doc section that staff referenced. I found no WiiM-specific Web API report from any source.
