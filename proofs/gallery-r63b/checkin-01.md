# Gallery R63B Check-in 1 (09:02 AM MT)

- Control C (`agent/gallery-r62b-coexist` @ `617803250ce8fe5261ab5e5005d0ffd35092c3e5`) completed real playable (`?mode=live&tier=rough`, 1280x720) 5-leg keyboard walk from Area 6 Key Room through Area 7 Gallery passing Left 1 & Right 1 bases, turning 180 deg toward the doorway, and walking back:
  - 218 live rAF frames, 16.03 m walked, 0 console/page errors.
  - Real viewport frame timing (separated from offline capture): median `rafDeltaMs = 1710.8 ms` (mean `1533.39 ms`, p95 `1921.3 ms`), median `drawLiveMs = 4.8 ms`, median `555,953` tris (max `668,441`), median `132` draw calls (max `154`).
- Scene-code profile on C complete across 7 matched poses; largest still-rendered distant/occluded contributions identified (gallery `InstancedMesh` architecture `81,480` tris rendered even behind camera/occluded + shadow-pass gap to inspect, plus non-gallery `burial` `45,382` tris, `pillars` `32,950` tris, `bridge` `31,468` tris, `hands` `18,484` tris).
- Next: run identical real live keyboard walk on unchanged `origin/main` (`f83ab78e`), diagnose the shadow/gallery-only occluded contribution, and test one conservative gallery-only candidate D against C.
