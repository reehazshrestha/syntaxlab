# Fix Vercel app build and standalone Remotion project type-check

Owner: Codex (sole agent).

Plan: Keep the standalone launch-video project outside the Next.js app TypeScript check, then run the production app build and record the result.

Progress: Added `brag-output/video` to the root TypeScript `exclude` list. Next.js app routes and the independent Remotion project have separate build configurations; the root app build should not resolve Remotion-only imports.

Verification: Removed the entire `brag-output/` directory at the user's request, including both MP4s, Remotion source and supporting screenshots. Root `tsconfig.json` no longer needs an exclusion. `npm run build` passes.

Delivery: Local workspace updated. The user pushed the previous avatar release from a separate Git clone; sync this deletion into that clone, commit it, push, and let Vercel redeploy.
