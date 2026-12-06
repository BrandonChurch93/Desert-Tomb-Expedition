# Round 31 checkpoint 1: the extra inspection lamp

Branch `agent/keyroom-inspect-lamp-r31`, pushed `ecfab6694ecbf1c3f7f02cef6e4cf6a75c8d7ce4` (fix `3dd69e3b`, main `2d275ded` merged), on Round 30's `047993e7`. Earlier branches untouched.

Answer, MEASURED through the real handlers, nothing drawn:
- Inside a view it is intentional: 22 stills ask for the stand-in at their own camera; torch unlit in its crate; one light.
- It was transferred: `frame()` left the view but not the request. After any such still every take frame held the stand-in 0.71 m from the walker's eye beside the holder's flame: two lights (frames 0, 450, 1768).
- A mount taken off at the walker's own eye lit the same lamp over an unlit torch in its crate.
- Fresh walk into holder use: never two; one in each holder.

Fix, `src/core/engine.ts` (outside my unit, as Round 30), 8 lines: `frame()` ends the request unless a mount is on; the stand-in burns only at a staged camera.

Old code fails 5 of 24; fixed 24 of 24. Stills, hands inspection, audit sequence: readings identical before and after.

Typecheck exit 0; keyroom 46 of 46; engine-in-node 5 of 5. Full `npm test`, proofs, final: next. No build, no render.
