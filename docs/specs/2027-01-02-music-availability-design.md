# Music availability: design

Ticket: Post-it PI-270. Code read on `develop` at `dad580d` (0.1.7). Status: **approved by the maintainer** (2027-01-02).

## Intent

An album never becomes available in Librarr: nothing writes `MusicAlbumStatus.AVAILABLE` or `MusicAlbum.available`, so a music request can never be completed. This document says which source makes an album available, how the associated request is completed, how the Jellyfin and Plex webhooks fit in, and how the Plex server token is renewed without the administrator.

## Decisions taken by the maintainer (2027-01-02)

1. **Source**: Jellyfin **and** Plex. An album is available as soon as one of them has it. Lidarr is never a source of availability.
2. **Music requests** (creation, sending to Lidarr) are a separate subject, ticket PI-365. This document only sets the contract between the two (§4).
3. **Plex token**: only the server token is renewed. The users' `plexToken` is out of scope.
4. **`enableMusicRequests`** stays `false` by default. It can be turned on only once requests and availability are both delivered, and a Lidarr server and a music source are configured (§8).

Everything else below is a proposal, settled by this document. Choices worth a look are marked **(call)**.

## Goals

- Albums present in a Jellyfin or Plex music library are shown as available, and stop being so when they leave every library.
- An approved request for an available album becomes `COMPLETED` and its author is notified.
- A new album is picked up within 15 minutes by the schedule, and within about a minute when a webhook is set up.
- The administrator signs in to Plex once; the server token is then renewed without them.

## Non-goals

- Creating music requests and sending them to Lidarr (PI-365), a Lidarr webhook, lastfm.
- Changing book availability. A probable bug found there is tracked in PI-366.
- Track-level availability, or a manual "match this item" action.

## Anti-goals

- An outage or an invalid token that empties the library in Librarr.
- A wrong album shown as available because of an approximate match.
- Availability that depends on a webhook being received.

## 1. Current state

### Data and jobs

- `MusicAlbum` is keyed by `musicBrainzId`, a MusicBrainz **release group** ID (same value as Lidarr's `foreignAlbumId`). `status` and `available` keep their defaults.
- `MusicRequest` has the same life cycle as `BookRequest`, but **no route creates one**: `POST /request` only accepts `ebook` and `audiobook`, while the music button posts `mediaType: 'music'` to it. `processApprovedMusicRequest` (`server/lib/requestProcessor.ts`) is an empty stub.
- `scanLidarrServer` (`server/job/arrLibraryScan.ts`) is the only code that creates `MusicAlbum` rows. It never touches their status.
- `availabilitySync` only handles Audiobookshelf; `mediaServerSync` delegates to it with `fullScan`, which only changes a log line.
- `downloadSync` and `downloadSyncReset` already follow music requests in the Lidarr queue. Nothing to change.
- `UnmatchedMediaItem` is generic enough to hold albums (`source`, `format`, `authors` are free strings).

### Jellyfin and Plex clients

Neither is called by a sync, and neither is usable as is:

- Both `getLibraries` and `getLibraryItems` **catch errors and return `[]`**. A sync could not tell an outage from an empty library.
- `JellyfinApi.getLibraryItems` asks for every item type, without paging.
- `PlexApi.getLibraryItems` asks a music section for its default type (artists), without paging and without `includeGuids`, so no MusicBrainz ID is returned.
- `JellyfinApi` authenticates with `X-Emby-Token` and `X-Emby-Authorization`. Jellyfin 12 [disables them by default](https://jellyfin.org/posts/jellyfin-release-12.0/), including on existing servers.
- **The Jellyfin API key cannot be saved**: `POST /settings/jellyfin` leaves `apiKey` out of its allowed fields, although the form sends it.
- Both connection tests succeed with a wrong key or token: they call endpoints that need no authentication (`/System/Info/Public`, `/identity`).

### Webhooks

- `server/routes/webhook.ts` only has `POST /readarr`, checked against `webhookSecret` (`x-webhook-token` header, or `token` in the query string).
- The secret is generated on the first call and is not shown anywhere in the UI or the API: it has to be read in `config/settings.json`.
- `CLAUDE.md` no longer announces missing webhooks: fixed by PI-262 (#74). It will only need the new routes.

### Plex token

- The server token (`plex.token`) is pasted by hand.
- The users' `plexToken` is written at each Plex login and never read.

### UI

- `enableMusicRequests` is a disabled checkbox marked "Coming soon" in Settings > General and in the setup wizard. Search and discovery hide music while it is off.
- `RequestButton` only shows "available" when both book formats are covered, so never for an album.
- `isMusicFullyAvailable` (`server/lib/availability.ts`, used by `hideAvailable`) looks for a completed request, not at the album's availability.

## 2. Approaches considered

### Source

| | Approach | Trade-off |
|---|---|---|
| A | Jellyfin only | Gives the release group ID directly, free webhook plugin. Useless to a Plex-only setup. |
| B | Plex only | Gives a release ID that must be converted; webhooks need a Plex Pass. |
| **C (chosen)** | Both, behind one sync | One shared sync, one small adapter per server. |
| D | Lidarr | Exact IDs and no media server needed, but breaks the rule "a download manager is never a source of availability". |

### Incremental sync

| | Approach | Trade-off |
|---|---|---|
| **A (chosen, call)** | List every album at each pass, do the costly work (MusicBrainz lookups) only for new items | A few paged requests per pass. Sees removals every 15 minutes, and has no date cursor to get wrong. |
| B | Ask only for items added since the last pass | Less traffic, but misses removals and re-matched albums, and depends on each server's "added" date. |

### Webhook effect

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | A webhook triggers a sync of its source | Independent of the payload. Plex [may only notify the artist](https://forums.plex.tv/t/webhook-for-new-artist-in-music-library/916364) when an album comes with a new artist, and a Jellyfin payload depends on the template set by the user. |
| B | Apply the item described in the payload | Faster by a few seconds, but a second matching path, fed by incomplete data. |

## 3. Data model

New entity `MusicAvailability`, counterpart of `WorkAvailability`:

| Column | Type | Notes |
|---|---|---|
| `id` | integer, PK | |
| `album` | many-to-one `MusicAlbum` | `onDelete: CASCADE` |
| `source` | varchar | `jellyfin` or `plex` |
| `sourceItemId` | varchar | Jellyfin item ID or Plex `ratingKey` |
| `sourceUrl` | varchar, nullable | link to the album on the server |
| `musicBrainzReleaseId` | varchar, nullable, indexed | release ID given by the server |
| `matchedBy` | varchar | `mbid` or `title`. Only `mbid` rows serve as the release → release group cache (§5) |
| `addedAt` | datetime, created | |
| `lastVerifiedAt` | datetime | last pass that saw the item |

- Unique on (`source`, `sourceItemId`). Several items may point to the same album (a standard and a deluxe edition): this is normal, not a duplicate. The `duplicate` reason is not used for music.
- `MusicAlbum` gets the `availability` one-to-many. `available` and `status` are kept and derived from the rows (§4).
- `UnmatchedMediaItem` gets a nullable `musicBrainzReleaseId`, the last release ID looked up without success.
- One migration creates the table and adds the column. Entity and migration are registered in `server/datasource.ts`.

## 4. Status life cycle

### Album

Recomputed for each album whose rows changed during a pass:

| Situation | `available` | `status` |
|---|---|---|
| At least one `MusicAvailability` row | `true` | `AVAILABLE` |
| No row left, album was `AVAILABLE`, an `APPROVED` request exists | `false` | `PROCESSING` |
| No row left, album was `AVAILABLE`, a `PENDING` request exists | `false` | `PENDING` |
| No row left, album was `AVAILABLE`, no such request | `false` | `UNKNOWN` |
| No row, album was not `AVAILABLE` | `false` | unchanged |

`PARTIALLY_AVAILABLE` is not used for music **(call)**: track counts differ between editions of the same album, so comparing them would flag complete albums as partial. Consequence: an album is available as soon as the server lists it, even if a track is missing.

### Request

- At the end of each pass, every `APPROVED` `MusicRequest` whose album is available becomes `COMPLETED`, and its author receives `MEDIA_AVAILABLE` (`mediaType: 'music'`, `format: 'music'`, already supported by the notification router).
- This looks at all approved requests, not only at albums that have just become available, so a request approved after the album arrived is completed too.
- `PENDING`, `DECLINED` and `FAILED` requests are left alone. A `COMPLETED` request stays so if the album later disappears, as for books.

### Contract with the music request ticket (PI-365)

- Creating a request sets the album to `PENDING`, approving it to `PROCESSING`. Availability never sets these two, except when an album leaves the library (table above).
- A request for an album already `AVAILABLE` is refused.
- Approving a request whose album is already available completes it directly, without calling Lidarr.
- Only this sync sets `AVAILABLE`.

## 5. Synchronisation

### Schedule

New module `server/job/musicAvailabilitySync.ts`, called from `availabilitySync` after Audiobookshelf, in its own `try`, so that a failure on one side does not stop the other. No new availability job:

| Trigger | Pass |
|---|---|
| `availability-sync`, every 15 min | incremental |
| `media-server-sync`, 4:00 AM | full: also retries the unmatched items |
| Webhook (§7) | incremental, only for the source that sent it |

It runs for each configured source (Jellyfin: hostname and API key; Plex: hostname and token), whatever `enableMusicRequests` says **(call)**: availability is then already right when music is turned on. This is how the Lidarr scan behaves today.

Only one music sync runs at a time. The two jobs above start together at 4:00, and a webhook can arrive at any moment: a call made during a run is remembered and causes one more run afterwards, full if one of the remembered calls was full, and covering every source they asked for.

### One pass, for one source

1. List the music libraries, then all their albums, page by page (500 per page).
2. Resolve each album to a `MusicAlbum` (below).
3. Create or update its `MusicAvailability` row, or its `UnmatchedMediaItem` if it has no row and nothing matches. An item is never in both tables.
4. **Only if every page of every library was read**, delete the rows and unmatched items of this source that were not seen.
5. Recompute the affected albums, then complete the requests (§4).

Safety rules:

- The client methods used by the sync throw on error. Any listing failure aborts the pass for that source before step 4: nothing is removed.
- If the server returns no music library at all, log a warning and remove nothing, as for Audiobookshelf today.
- A source that is no longer configured (empty hostname) has its rows and unmatched items deleted at the next pass. Completed requests do not change.
- Errors are logged as a status and a message, never as the raw axios error: it carries the request headers, hence the token.

### What is asked to each server

| | Jellyfin | Plex |
|---|---|---|
| Music libraries | `/Library/VirtualFolders`, `CollectionType` = `music` | `/library/sections`, `type` = `artist` |
| Albums | `/Items` with `ParentId`, `Recursive=true`, `IncludeItemTypes=MusicAlbum`, `Fields=ProviderIds`, `StartIndex`, `Limit` | `/library/sections/{key}/all` with `type=9`, `includeGuids=1`, `X-Plex-Container-Start`, `X-Plex-Container-Size` |
| Identifiers | `ProviderIds.MusicBrainzReleaseGroup`, `ProviderIds.MusicBrainzAlbum` (release) | `Guid[].id` = `mbid://<release>` |
| Title, artist | `Name`, `AlbumArtist` | `title`, `parentTitle` |
| Link | `{server}/web/#/details?id={id}` | `https://app.plex.tv/desktop/#!/server/{machineId}/details?key=%2Flibrary%2Fmetadata%2F{ratingKey}` |
| Authentication | `Authorization: MediaBrowser Token="…"` instead of the `X-Emby-*` headers | `X-Plex-Token` |

`machineId` is read from Plex's `/identity` at each pass and at sign-in, and overwritten when it changed: nothing clears it today when the address changes. When it changed, the Plex rows and unmatched items are deleted before the pass: `ratingKey` values are small numbers, reused by every server for other albums.

That a Plex `mbid://` is a release, not a release group, comes from forum reports. The plan's first task checks it against a real server. If it turned out to be a release group, step 1 below would match it directly and step 2 would be unused for Plex.

### Matching

In order, stopping at the first success:

1. **Release group ID** given by the server: equals `MusicAlbum.musicBrainzId`. If no such album exists, create it with the server's title and artist.
2. **Release ID**: converted to a release group ID, then as in 1.
   - First through the `mbid` rows of `MusicAvailability` that already carry this `musicBrainzReleaseId`.
   - Otherwise through MusicBrainz, 50 releases per call: `GET /ws/2/release?query=reid:(a OR b …)&limit=100`, which returns each release with its release group (checked on 2027-01-02). At one call per 1.1 s, a first scan of 5,000 albums takes about 2 minutes. Each batch is saved before the next one.
3. **Title and artist**, only for items without a release group ID whose release ID is missing or unknown to MusicBrainz: both must be equal to those of exactly one `MusicAlbum` already in the database, after the normalisation used for books (`normalizeTitle`, moved to a shared helper). No "contains", no MusicBrainz search **(call)**: live albums, reissues and self-titled albums make approximate matches wrong too often.

Consequences:

- An album without any MusicBrainz ID that Librarr does not know is listed as unmatched. If someone requests it later, step 3 finds it at the next pass and completes the request.
- If a MusicBrainz call fails, its items are left as they were and retried at the next pass. They are not reported as unmatched.
- A match is kept as long as the server lists the item. Only an identifier can change it: when the IDs now resolve to another album (fixed on the server), the row moves and both albums are recomputed. Step 3 is therefore not evaluated again for an item that already has a row: a title changed by the Lidarr scan, or a second album with the same title, does not make an album unavailable.
- Creating an album must tolerate a concurrent insert by the Lidarr scan: insert or ignore on `musicBrainzId`, then read back.

### Unmatched items

- Stored in `UnmatchedMediaItem` with `source` = `jellyfin` or `plex`, `format` = `music`, `reason` = `unmatched`, artist in `authors`, library name and link.
- At each pass they are marked as seen and steps 1 and 3 are tried again. The MusicBrainz call of step 2 is made at once when the release ID is new or has changed (album tagged or identified after it was first seen), otherwise only during the full pass. The same rule applies to a `title` row whose release ID appears or changes.
- As for books: dismissing an item removes it until the next pass, and items gone from the server disappear.

## 6. Plex server token

### What Plex allows

- plex.tv now issues [JWTs valid for 7 days](https://developer.plex.tv/pms/), renewed with a key pair owned by the application, "including after expiration".
- A Plex Media Server **does not accept these JWTs yet**, contrary to what the documentation suggests. A Plex employee confirmed it on 2026-11-03, then [announced on 2026-11-04](https://forums.plex.tv/t/jwt-authentication/931646/36) that `/api/v2/resources`, called with a JWT, returns an `accessToken` that the server accepts, and that this will keep working once servers support JWTs.

So two tokens are involved: the **plex.tv JWT**, which Librarr renews, and the **server token**, which it reads from plex.tv with that JWT and uses as today in `plex.token`.

### Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Sign in once, then renew the JWT and read the server token again | Real automatic renewal. Relies on a recent plex.tv behaviour. |
| B | Sign in once with the current PIN flow, keep the long-lived token, ask to sign in again when it is refused | Simple, but nothing is renewed: this only makes reconnecting easier. |

Plan 3 starts with a throwaway check of A against the maintainer's server, which needs them to sign in once. **If A fails there, build B**; the UI is the same.

### Signing in

In Settings > Media servers, once the Plex hostname is saved, a "Sign in with Plex" button:

1. `POST /settings/plex/link`: generates an Ed25519 key pair, creates a PIN carrying the public key, returns the PIN ID and the plex.tv URL opened in a popup, as on the login page. The pending key stays in memory.
2. `POST /settings/plex/link/check`, polled by the page: exchanges the PIN for the JWT. plex.tv returns an old-style token instead when something is wrong with the key: if the answer is not a JWT, fail and store nothing.
3. Reads `/api/v2/resources` and keeps the entry that provides `server` and whose `clientIdentifier` equals the server's `machineId`. If there is none, the error says that this Plex account has no access to this server.
4. Saves the server token, the JWT and the private key.

Both routes require `MANAGE_SETTINGS_MEDIA_SERVERS` and have their own rate limit, high enough for the polling.

- **Separate client identifier**: the link uses its own, not `main.plexClientId`. Registering a key makes the old tokens of the same device expire, which could affect the Plex user login.
- **Storage**: new optional `plex.link` object in `settings.json` (client identifier, key ID, private key, JWT, expiry, last error), in clear text like the other secrets. `GET` and `POST /settings/plex` currently return everything except `token`: they must list the returned fields explicitly, so that `link` never leaves the server. They add `linked` (boolean) and `linkError`.
- **No new dependency**: `node:crypto` generates the key and signs the JWT (checked).

### Renewal

One function: get a nonce, sign a device JWT, exchange it for a new plex.tv JWT, read the server token again, save. Two simultaneous calls share the same run. It is called:

- by a new daily job `plex-token-refresh` (2:00 AM), which does nothing when Plex is not linked;
- when the Plex server answers 401 during a sync: renew once, then retry the request once. This also covers a Librarr that was stopped for more than 7 days.

| Failure | Effect |
|---|---|
| plex.tv unreachable or 5xx | Keep the current tokens, log, retry at the next call |
| Key or JWT refused by plex.tv | `linkError` is set; the settings page shows that Plex must be signed in to again |
| Server still answers 401 after a renewal | Same, and the sync of this source stops without removing anything |

**Existing installations**: a pasted token keeps working and the field stays, also in the setup wizard. It is not renewed; if the server refuses it, the page suggests signing in with Plex. Saving a pasted token, another hostname or another port deletes the link.

## 7. Webhooks

Same secret as Readarr, same check (`x-webhook-token` header, or `token` in the query string), moved to a function shared by the three routes. They stay under `/api/v1/webhook/`, already exempt from the CSRF check.

| | `POST /webhook/jellyfin` | `POST /webhook/plex` |
|---|---|---|
| Sent by | the official [Webhook plugin](https://github.com/jellyfin/jellyfin-plugin-webhook), "Generic" destination | Plex account settings, [Plex Pass required](https://support.plex.tv/articles/115002267687-webhooks/) |
| Token | `x-webhook-token` header | query string only: Plex only takes a URL |
| Body | JSON from the template below | `multipart/form-data`: JSON in `payload`, sometimes a thumbnail |
| Triggers a sync | `NotificationType` = `ItemAdded` or `ItemDeleted`, `ItemType` = `MusicAlbum` | `event` = `library.new`, `Metadata.librarySectionType` = `artist` |

Jellyfin template, shown in the settings page:

```json
{"NotificationType": "{{NotificationType}}", "ItemType": "{{ItemType}}"}
```

Behaviour common to both:

- 401 if the token is wrong. Otherwise 200, with `ignored` for other events, an unreadable text or multipart body, or a source that is not configured, as for Readarr. For Plex the token is checked before the multipart body is read; JSON bodies are already parsed by the global `express.json` (1 MB limit), as for Readarr today.
- The Jellyfin plugin sends its JSON as `text/plain` unless a `Content-Type` header is configured, and the global parser skips that type. The route accepts both: it adds `express.text` and parses the text itself. The instructions do not need to mention that header.
- The sync starts 60 seconds after the first event, and the events received meanwhile are covered by it: importing 50 albums causes one sync, not 50. The server also gets time to identify the album. The answer does not wait for the sync.
- The payload only says that something changed. Its content is never written to the database.
- The Plex body is read with `express.raw` (5 MB limit), then `new Response(body, { headers }).formData()`. Node does this alone (checked), so no multipart dependency. The thumbnail is ignored.
- If Plex is late, silent or has no Plex Pass, the 15-minute schedule does the work.

**Showing the secret**: new `GET /settings/webhook` (`MANAGE_SETTINGS_MEDIA_SERVERS`) returns the token, creating it if needed. The Media servers page shows, for each configured server, the URL to copy (from `applicationUrl`, otherwise the browser's address), plus the header and the template for Jellyfin.

## 8. Settings and UI

### `enableMusicRequests`

- Default: `false`, unchanged. Nobody gets music turned on by an update.
- The checkbox stays disabled until PI-365 and this work are both delivered. "This work" means plan 1 (§11): webhooks and Plex sign-in are not required. **The later of plan 1 and PI-365 removes "Coming soon"**, adds the rule below with its tests, and changes the wizard.
- Rule: the checkbox is enabled when there is at least one Lidarr server and one configured music source; otherwise a hint says what is missing. `POST /settings/main` applies the same rule and answers 400, so that the API cannot bypass it. Both only block the change from off to on: turning music off is always possible, and the page, which sends this field with every save, keeps working when music is on and a server was removed.
- If Lidarr or the last source is removed afterwards, the setting stays on and the page shows a warning **(call)**: turning it off silently would hide the users' music.
- Setup wizard: the music checkbox is replaced by a line saying that music is enabled in the settings, since the servers are only entered in later steps.

Until then, availability is computed but hardly visible: search and discovery hide music.

### Changes delivered with this work

| Where | Change |
|---|---|
| `POST /settings/jellyfin` and its form | Accept and save `apiKey`. The form must leave an empty key out, as it does for Plex and Audiobookshelf: the key is never sent to the browser, so any other edit would erase it. Deleting the server must clear it |
| Jellyfin and Plex connection tests | Call the library listing used by the sync, so a wrong key fails. When the form sends no key or token, use the saved one, only if the hostname and port are the saved ones |
| Media servers page | "Sign in with Plex" and its state, webhook details |
| `GET /music/:id` | Return the album's `availability` |
| `GET /discover/music` | Add the local album data (`enrichWithMedia`), as search does: it returns raw MusicBrainz results today |
| Album page | "Available on Jellyfin / Plex" with the link, as on the book page |
| `RequestButton` | Music: "available" when `status` is `AVAILABLE` |
| `isMusicFullyAvailable` | Use the album's status instead of its requests |
| Unmatched page | Colour for `music`; "Open in Audiobookshelf" becomes a label valid for any source |
| `en.json`, `fr.json` | Texts for all of the above |

## 9. Documentation

| File | Change |
|---|---|
| `CLAUDE.md` | `MusicAvailability` entity, `/webhook` routes, `plex-token-refresh` job, sync rows, "planned" removed for Jellyfin and Plex, rule "Jellyfin/Plex = sources for music, Lidarr never" |
| `docs/settings/03-media-servers.md` | Jellyfin and Plex: library scanning, matching, webhook setup (with the Plex Pass condition), Plex sign-in, sync table |
| `docs/features/03-music.md` | Availability described as working; requests stay "Coming soon" until PI-365 |
| `docs/settings/09-jobs.md` | New job, and the two sync jobs now cover music |
| `docs/settings/10-unmatched.md` | Music items and their matching rules |
| `docs/settings/01-general.md` | Conditions of the music checkbox, when it is unlocked |
| `README.md` | Check that the Jellyfin and Plex rows stay accurate |

## 10. Tests

Unit and integration (Vitest), following the existing mocks:

- **Clients**: paging, parameters, authentication header, errors thrown and not turned into `[]`.
- **Matching**: each step, its order, a release converted from the cache and through MusicBrainz, two local albums with the same title and artist (no match), a `title` row not used as a cache and kept after a rename, a release ID that appears later and is looked up in an incremental pass, MusicBrainz failing.
- **Sync**: failure on the second page removes nothing; no music library removes nothing; album in both servers then removed from one, then from both; two items for one album; item moved to another album; source no longer configured; call received during a run; 50 webhook events causing one run.
- **Status and requests**: each row of the §4 table, request approved after the album arrived, one notification per request and none at the next pass.
- **Plex token**: sign-in, answer that is not a JWT, server not found in the account, renewal after expiry, 401 then retry, plex.tv down, and **no secret in the settings responses or the logs**.
- **Webhooks**: wrong token, other event, other library type, Jellyfin body as JSON, as plain text and malformed, real Plex multipart body with and without thumbnail.
- **Settings**: Jellyfin key saved, kept when another field is edited, cleared when the server is deleted; connection test failing with a wrong key. With the unlocking (§8): `enableMusicRequests` refused from off to on without Lidarr or source, other settings still saved when it is already on.
- **Migration**: new test that runs all the migrations on an in-memory SQLite database and checks that no schema difference with the entities is left. Today no test runs a migration, and production runs them at startup.

End to end (Playwright): media servers page, album page with an available album, unmatched page with a music item.

Manual, before release: one Jellyfin and one Plex with real music, a webhook from each, a Plex sign-in.

## 11. Delivery

Three plans, in this order:

1. **Library sync**: checks against real servers, clients, `MusicAvailability`, sync, statuses, unmatched items, settings fixes, album page.
2. **Webhooks**: routes, trigger, settings page.
3. **Plex token**: throwaway check, sign-in, renewal.

Plans 2 and 3 each need plan 1 but not one another. PI-365 can be done before or after; the later of plan 1 and PI-365 unlocks `enableMusicRequests`.

## 12. Risks

- **Plex token**: the chosen approach relies on a behaviour announced on a forum, not in the documentation. Checked first, with approach B as the fallback.
- **Untagged libraries**: albums without MusicBrainz IDs end up as unmatched, possibly in large numbers. Accepted: a missing album is better than a wrong one. The documentation recommends tagging with Picard.
- **Plex IDs**: release or release group, checked first (§5).
- **The token in the Plex webhook URL** can appear in the access log of a reverse proxy. Plex offers no other way; the documentation says so.
