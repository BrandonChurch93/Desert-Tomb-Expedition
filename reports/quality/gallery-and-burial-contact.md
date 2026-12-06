# Does the scorpion clear the gallery, and can the torch reach the oil?

Both experiments test the geometry used by the world, not a judgement of its appearance. Neither candidate is installed by this report.

## Gallery

The probe loads the GLB and uses the runtime part-name mapping to assign its geometry to the animated rig. At each fixed tick it tests mesh bounds first, then transformed triangles against the actual 16 plinth and 16 statue gameplay boxes. It does not interpret decorative lean as a rotation of the collision box. The run is continuous: emerge toward the fight position, hiss, raise tail, overhead strike, sweep strike, back away. It does not reset the scorpion between actions. This is a prescribed rig sequence, not a recording of every event in the walk; floor, other solids, fall and contact shadows are outside this check.

Distinct intersecting mesh/box pairs per phase (not numbers of frames or visual scores):

| Geometry and rig | Approach, 240 ticks | Hiss, 90 | Tail lift, 90 | Overhead, 60 | Sweep, 60 | Back away, 90 |
|---|---:|---:|---:|---:|---:|---:|
| Installed | 1 | 0 | 0 | 0 | 0 | 0 |
| R22 runtime trial, e670ff2e | 10 | 2 | 2 | 2 | 2 | 3 |

On the installed approach, the left forearm intersects the left eighth plinth between ticks 48 and 64. On the R22 approach, the left claw and several legs clip the eighth bay; at the other end of the move the right palm and movable claw intersect the seventh right statue. Those two claw parts still intersect that box in the 300 sampled combat ticks. The left rear leg clips the eighth plinth again on retreat. A clearance quoted for a reset combat pose does not establish clearance during travel. The next comparison needs the actual event sequence, the fall and a lit foot/contact-shadow check.

## Burial chamber

The active fallback walk reaches its oil-lighting action just after tick 34,089. The action successfully changes the lit flag. It does not supply a keyed hand trajectory. The probe assembles the separate left hand, torch mount and flame tip, transforms the oil mesh to world space, and finds the closest point on its triangles, not the closest vertex or shortest distance on the floor plan.

| Distance from flame tip to oil surface | Installed | R3 oil trial |
|---|---:|---:|
| Supplied static hand | 1.18716 m | 1.42030 m |
| Neutral performer sampled at the walk trigger | 1.10347 m | 1.33847 m |

R3 extends the feed horizontally but lowers the oil, increasing both gaps. Neither measurement is the height of a torch during a finished ignition shot. Keep the low feed; test a believable reaching movement at its real interaction, without changing ordinary walking height.

## Repeat on a checked-out revision

Use the matching geometry, rig, loader and level data. On a work revision without these tools, copy the probe source there first. Both commands use the already installed bundler; no browser, network service or render is required.

```sh
node_modules/.bin/esbuild tools/scorpion-gallery-clearance.ts --bundle --platform=node --format=esm --outfile=/tmp/tomb-scorpion-gallery.mjs
node /tmp/tomb-scorpion-gallery.mjs
node_modules/.bin/esbuild tools/burial-ignition-clearance.ts --bundle --platform=node --format=esm --loader:.woff2=dataurl --outfile=/tmp/tomb-burial-ignition.mjs
node /tmp/tomb-burial-ignition.mjs
```
