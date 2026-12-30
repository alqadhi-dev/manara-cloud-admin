# Source recovery status

This repository contains a partial recovery of the Manara Cloud Admin application from the Vercel deployment source snapshot.

## Recovered source files

- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/api/instances/route.ts`
- `src/app/api/instances/[id]/route.ts`
- `src/app/layout.tsx`
- `src/lib/auth.ts`
- `src/lib/db.ts`
- `src/package.json`
- `src/tsconfig.json`
- `src/next-env.d.ts`

These files were retrieved from the deployment's source-file snapshot and committed without intentional logic changes.

## Recovered production assets

- `recovery/page.bundle.js`
- `recovery/styles.css`

These are browser-delivered compiled assets. They are useful for reference and visual analysis, but are not replacements for the original editable source files.

## Still missing

- `src/app/page.tsx` — the deployment API response truncates this large source file.
- `src/app/globals.css` — the deployment API response truncates this large source file.

Do not treat this repository as a complete, build-verified restoration until those two files have been recovered or faithfully reconstructed and tested.

## Safety boundaries

No Neon database records, Vercel environment variables, authentication secrets, production API settings, or production deployment were changed during recovery.
