# Video Editor & Music – Investigation & Recommendations

## Implemented Solution (Internet Archive URLs)

**One-click "Add music"** – User toggles "Musiqi əlavə et"; backend picks a random track from curated archive.org URLs; FFmpeg fetches and mixes. No music stored on our platform.

- **Config**: `apps/api/src/media/background-music.config.ts` – add more URLs from archive.org
- **Backend**: `media.processor.ts` resolves `addMusic` → `musicUrl`; `video-editing.service.ts` passes URL to FFmpeg
- **Frontend**: `VideoSection.tsx` – "Musiqi əlavə et" switch; `addMusic` in `videoEditsPayload`

---

## Previous State (for reference)

### Video Editor (VideoSection.tsx)
- **Location**: `apps/public/src/modules/listings/components/create/sections/VideoSection.tsx`
- **Features**: Trim, effects, color, transform, text overlay, audio (mute original, add music)
- **Music UI**: "Səs və musiqi" panel – one-click "Musiqi əlavə et" toggle

### Backend Flow
1. **TUS upload** (`tus-upload.service.ts`): Video file uploaded via TUS; `videoEdits` (incl. `addMusic`) passed as base64 JSON in metadata
2. **Media processor** (`media.processor.ts`): Resolves `addMusic` → random `musicUrl` from config; passes to `video-editing.service`
3. **Video editing** (`video-editing.service.ts`): FFmpeg accepts `musicUrl` (fetches from archive.org directly)

---

## Options for Adding Music

### Option 1: Curated Music Library (Recommended – No MinIO)

**Idea**: Ship a small set of royalty-free tracks (e.g. 10–20) in the app or on a CDN. User selects from the library; backend receives `musicId` or `musicUrl`.

**Pros**:
- No MinIO load for music
- No external API dependency
- Predictable, fast, free
- Simple UX: "Musiqi kitabxanası" tab with preview + select

**Implementation**:
1. **Frontend**: Add `musicId?: string` to `VideoEdits` (instead of or in addition to `music?: File`)
2. **Music library**: JSON config with `{ id, name, url, duration }` – URLs point to CDN or `/public/music/` assets
3. **Backend**: Accept `musicUrl` in video edits; download to temp before FFmpeg; delete after processing
4. **Sources**: Pixabay (manual download), Musopen, Free Music Archive, or bundled CC0 tracks

**Storage**: App assets (`public/music/`) or a separate CDN bucket – not MinIO.

---

### Option 2: User-Uploaded Music (Current UI, Needs Backend)

**Idea**: Keep "Musiqi seç" file input; upload the music file separately and pass its path to the video editor.

**Pros**:
- User can use any audio file
- No music storage in your system

**Cons**:
- Two uploads (video + music)
- Need a separate upload endpoint for music (multipart or TUS)
- Music stored temporarily only during processing

**Implementation**:
1. Add `POST /media/upload-music` – multipart upload, returns temp path or S3 key
2. Frontend: upload music first (if selected), get `musicUrl` or `musicKey`
3. Include `musicUrl` in `videoEditsPayload` sent with TUS metadata
4. Backend: download from URL or read from temp; pass path to FFmpeg

**MinIO**: Could use a short-lived temp key or `/tmp` – no long-term storage.

---

### Option 3: External Music API (Pixabay, etc.)

**Reality check**:
- **Pixabay**: API supports images/videos, **not music** (music exists on site but no API)
- **Musopen**: No public API; manual download only
- **Mubert / Epidemic Sound**: Paid APIs
- **Free APIs**: Very limited; most require paid plans

**Conclusion**: No reliable free music API for programmatic access. Curated library is more practical.

---

### Option 4: Store Music in MinIO

**Idea**: Upload curated tracks to MinIO; user selects by ID; backend fetches from MinIO.

**Pros**: Centralized storage, same infra as videos/images.

**Cons**:
- You wanted to avoid loading MinIO with music
- Adds storage and bandwidth cost
- Same result as CDN but with your own infra

**Recommendation**: Prefer CDN or app assets over MinIO for music.

---

## TikTok-Style Editor – Feasibility

**What “TikTok-style” usually means**:
- Vertical 9:16
- Trim, filters, text, stickers
- Music library with search, preview, sync to video
- Possibly AI-generated music

**Current editor**: Already has trim, effects, text, aspect ratio (including 9:16), mute, music.

**Gap to “TikTok-like”**:
1. **Music library** – Add selectable tracks (curated library) instead of only file upload
2. **Stickers** – More work; not critical for listings
3. **Music sync** – FFmpeg already supports mixing; no special sync needed for background music

**Difficulty**: Medium. The main missing piece is a working music flow (library or upload) and wiring it to the backend.

---

## Recommended Path

### Phase 1: Make Music Work (Curated Library)

1. **Curated tracks**  
   - Download 10–20 royalty-free tracks (Pixabay, Musopen, FMA)  
   - Store in `apps/public/public/music/` or a CDN

2. **Frontend**
   - Add "Musiqi kitabxanası" tab in the audio panel
   - List tracks with name, duration, preview
   - On select: set `musicId` in `videoEdits` (and optionally keep `music` for user upload)

3. **API / payload**
   - Extend `VideoEditsPayload`: add `musicId?: string` or `musicUrl?: string`
   - Resolve `musicId` → `musicUrl` on backend (or send URL directly)

4. **Backend**
   - In `media.processor` or `video-editing.service`:
     - If `musicUrl`: download to temp, pass path to FFmpeg
     - If `musicPath`: use directly (for future upload flow)
   - Add `musicVolume` to payload (already in DTO)

5. **No MinIO for music** – Use app assets or CDN only.

### Phase 2 (Optional): User-Uploaded Music

- Add `POST /media/upload-music` for one-off music uploads
- Frontend: upload music when user selects file; include `musicUrl` in `videoEditsPayload`
- Backend: download from returned URL, process, then delete temp file

---

## Summary

| Approach              | MinIO Load | Cost   | Complexity | Recommendation |
|----------------------|------------|--------|------------|----------------|
| Curated library      | None       | Free   | Low        | ✅ Primary     |
| User upload          | Minimal    | Free   | Medium     | ✅ Secondary   |
| External API         | None       | Paid   | Medium     | ❌ Skip        |
| Music in MinIO       | High       | Storage| Low        | ❌ Avoid       |

**Next steps**:
1. Add `musicId` / `musicUrl` to `VideoEditsPayload` and wire it through TUS metadata
2. Create a small music library config and UI
3. Update backend to support `musicUrl` (download → temp → FFmpeg)
4. Add `musicVolume` to the payload if not already sent
