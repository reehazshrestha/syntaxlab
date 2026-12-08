# 2026-12-08 — launch video

**Task:** Produce a short shareable launch video for SyntaxLab using the `brag` creative rules and Remotion.

## Delivered

- `brag-output/brag.mp4` — 1920×1080, 30 fps, 737 frames, 24.6 s, H.264/AAC.
- `brag-output/brag.jpg` — settled hero poster, baked as frame 0.
- `brag-output/brag-plan.md`, `brag-output/share-copy.txt`.
- `brag-output/video/` — Remotion composition, local fonts, audio and image assets.
- `brag-output/work/` — source captures, crops, stills, master render.

## Source of truth

- Live https://syntaxlab-code.vercel.app captured 2026-12-08 in dark theme at 1920×1080.
- Public profile `/u/reehaz` captured the same day for the XP/badges/lessons scene. The student's real name is cropped out; the public handle remains.
- Landing terminal stats (4/4, 0.4s, +50 XP) are the product's own on-page illustration.
- No invented metrics, domains, testimonials or staged lesson output.

## Audio

- Music: "Happy Beats / Business Moves" Vol. 12, Sascha Ende (ende.app), CC BY 4.0.
- SFX: Kenney (CC0), via the brag skill asset pack.
- Cuts aligned to the track's 109.96 BPM beat grid; loudness normalised to about −16 LUFS.

## Verification

- `ffprobe`: 737 video frames at 30 fps; AAC 48 kHz stereo; duration 24.6 s.
- Poster frame equals frame 0.
- Stills checked for every scene: no overflow, no overlap, no ghosted layers.
- Audio check: no silent stretch above 0.5 s at −45 dB; peak −0.67 dB.
- `npx tsc --noEmit` not run for the Remotion folder (separate throwaway project); render itself passed.

## Notes

- The delivered video is a separate artifact; no app code, SQL or runtime dependencies changed.
- Source images are untracked build output under `brag-output/`; the Remotion project there is self-contained.
