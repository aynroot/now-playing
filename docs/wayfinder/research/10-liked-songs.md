# Research 10: Liked Songs button (save, check, remove)

Date researched: 2026-12-08. Sources: developer.spotify.com (raw page HTML and the published OpenAPI schema), plus RFC 6749 for one OAuth rule. No live API calls were made. VERIFIED means stated on a cited page. UNCERTAIN means not stated, conflicting, or my inference.

## Bottom line

A development-mode app uses the generic library endpoints with track **URIs** in the **query string**. The old `/me/tracks` save, remove and contains endpoints are listed as removed. Add the scopes `user-library-modify` and `user-library-read`; the user has to log in again once.

## 1. Endpoints (VERIFIED)

Base URL `https://api.spotify.com/v1`, header `Authorization: Bearer <access token>`.

| Action | Request | Scope needed for a track | Success response |
|---|---|---|---|
| Save (like) | `PUT /me/library?uris=spotify%3Atrack%3A{id}` | `user-library-modify` | 200, empty body |
| Check | `GET /me/library/contains?uris=spotify%3Atrack%3A{id}` | `user-library-read` | 200, JSON array of booleans, e.g. `[false]` |
| Remove (unlike) | `DELETE /me/library?uris=spotify%3Atrack%3A{id}` | `user-library-modify` | 200, empty body |

- `uris` is a required **query** parameter (`in: query`): a comma-separated list of Spotify URIs, maximum 40. Bare IDs are not the documented format. No request body is defined.
- The documented example for several items has one boolean per URI (`[false,true]` for two).
- `spotify:track:{id}` and `spotify:episode:{id}` are both supported types on all three.
- Documented statuses on all three: 200, 400, 401, 403, 429. 400 covers a missing `uris`, bad URI format, unsupported type, or more than 40 URIs.
- Note that save returns 200, not the 204 that the player controls return.
- Error body: `{"error": {"status": <int>, "message": <string>}}`. A quota 429 adds `"reason": "QUOTA_EXCEEDED"`.

Sources:
- https://developer.spotify.com/documentation/web-api/reference/save-library-items
- https://developer.spotify.com/documentation/web-api/reference/check-library-contains
- https://developer.spotify.com/documentation/web-api/reference/remove-library-items
- https://developer.spotify.com/reference/web-api/open-api-schema.yaml
- https://developer.spotify.com/documentation/web-api/references/changes/july-2026 (429 body)

### Scope listing on the reference pages

The pages list more scopes than the table above:

- Save and remove: `user-library-modify`, `user-follow-modify`, `playlist-modify-public`
- Check: `user-library-read`, `user-follow-read`, `playlist-read-private`

These endpoints also handle follows and playlists. The migration guide says "Appropriate scopes need to be passed depending on the entities being saved" (VERIFIED). That only the `user-library-*` scope is needed for a track is my inference from that sentence and the scope descriptions (UNCERTAIN, though strongly implied). Neither the guide nor the reference pages give a per-type mapping. If a track call returns 403 with only the library scopes, this is the first thing to check.

The scopes page still lists only the old per-type endpoints under `user-library-*`. Source: https://developer.spotify.com/documentation/web-api/concepts/scopes

## 2. Effect of the February 2026 changes (VERIFIED)

- Added: `PUT /me/library`, `DELETE /me/library`, `GET /me/library/contains`.
- Removed for development mode: `PUT /me/tracks`, `DELETE /me/tracks`, `GET /me/tracks/contains` (and the other per-type save/remove/contains endpoints). `GET /me/tracks` (list saved tracks) remains.
- The OpenAPI schema marks the three old track endpoints `deprecated`. Do not copy older examples that use them.
- New development-mode apps got the restrictions on 11 Feb 2026.
- July 2026: development-mode quota is counted per developer account across all Client IDs, in shared endpoint buckets. No numbers are published.
- The changelog navigation lists nothing newer than July 2026. The March and May entries do not touch library endpoints.

Sources:
- https://developer.spotify.com/documentation/web-api/references/changes/february-2026
- https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide
- https://developer.spotify.com/documentation/web-api/references/changes/march-2026
- https://developer.spotify.com/documentation/web-api/references/changes/may-2026
- https://developer.spotify.com/documentation/web-api/references/changes/july-2026

### Two conflicts in the primary sources (UNCERTAIN)

1. **Query or body.** The migration guide's example is `spotify.put('/me/library', { uris: [...] })`, which reads like a JSON body. It is pseudo-code for an unnamed client. The reference pages and OpenAPI schema say query parameter. Follow the reference and confirm with one live call.
2. **Existing apps.** The guide says existing development-mode apps were migrated on 9 Mar 2026. The announcement blog says endpoint-access changes for existing integrations were postponed. This does not change the recommendation, since `/me/library` is the documented path either way. Source: https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security

## 3. Existing logins when scopes are added

VERIFIED:
- Scopes are set in the `scope` parameter of the authorize request, and the user is asked to grant them. Sources: https://developer.spotify.com/documentation/web-api/concepts/authorization, https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow
- Under OAuth 2.0, a refresh request cannot obtain a scope that was not originally granted. Source: RFC 6749 section 6, https://www.rfc-editor.org/rfc/rfc6749#section-6
- The Spotify refresh request documents no `scope` parameter. A new authorization starts a new 6-month refresh token lifetime. Source: https://developer.spotify.com/documentation/web-api/tutorials/refreshing-tokens
- `show_dialog` (default false): an already-approved user "may be automatically redirected"; `true` forces the approval screen. Source: https://developer.spotify.com/documentation/web-api/tutorials/code-flow

Conclusion (inference from the above): **yes, one re-login is needed.** Tokens stored from before keep only their old scopes, and refreshing will not add the new ones. Send the user through the PKCE authorize flow again with the full scope list (old plus new).

UNCERTAIN:
- Spotify does not document whether the consent screen appears automatically when an approved app asks for extra scopes. `show_dialog=true` on this re-login would force it.
- The status and message for a missing scope are not documented per endpoint. Expect 401 or 403.

Suggested handling (my design, not Spotify guidance): store the `scope` string returned by the token endpoint, and if it lacks either library scope, show the existing "Log in again" button. If a refresh response omits `scope`, keep the stored value.

## 4. Notes for the build (UNCERTAIN, needs a live test)

- **"Liked Songs".** The pages say "saved in the current user's library" (and "Your Music"), not "Liked Songs". That saving a track URI puts it in Liked Songs is the expected behaviour but should be confirmed in the Spotify app.
- **Track relinking.** Spotify warns that operations such as saving should use the original ID in `linked_from`, not a relinked one. But `linked_from` is on the February 2026 removed-fields list. The relinking page does not list the player endpoints among those that relink, so using `item.uri` from playback state is the practical choice. A relinked track could show as not liked when it is. Source: https://developer.spotify.com/documentation/web-api/concepts/track-relinking
- **Local files, ads, no item.** The library pages do not say what happens for local files (`item.is_local`). Hide or disable the button when `item` is null, `is_local` is true, or the item is not a track.
- **Request volume** (suggestion): call check once per track change, not on every 3 s poll. A like made on the phone then shows only at the next track change or a manual recheck.

## 5. Live test checklist

1. Re-login with the two new scopes; confirm the returned `scope` includes them.
2. `GET contains` on the current track returns `[false]` or `[true]` matching the Spotify app.
3. `PUT` returns 200 and the track appears in Liked Songs; `contains` then returns `[true]`.
4. `DELETE` returns 200 and the track disappears.
