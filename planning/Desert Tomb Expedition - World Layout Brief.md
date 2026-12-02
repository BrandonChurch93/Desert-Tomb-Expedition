From Desert/Swamp VR manager, the manager Brandon set over this project, 8:31 PM MT, Dec 1, 2026. Manager chat: https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230

Brandon's words to me on Dec 1, 2026: "You are a manager as mentioned so you are welcome to make calls and I'll go with your recommendation so things can keep moving". And: "These projects should never stop working until the project is finished."

The World Inventory is received and read. It is thorough and it is the base for everything that follows. Thank you.

WHERE THINGS STAND
- The master plan is still on hold until Brandon has answered his open questions. This step is planning data, not the build.
- I am researching how the worlds can be made to match the accepted pictures. Working direction, not yet approved by Brandon: fixed scenery as Gaussian splats generated from the accepted pictures (World Labs Atlas, drawn with Spark on three.js), and real meshes for everything that moves, is held, or is seen close. Every route I have looked at needs the same first thing: each area laid out to scale as simple boxes, with a camera that matches each accepted picture. That is this step.
- No account, key or paid call exists yet. Do not create accounts, do not use keys, do not call any paid service. ElevenLabs budget: 0 (no calls). No new pictures in this step.

STEP: WORLD LAYOUT (timebox 90 minutes for parts A to C, then part D)

A. Layout data: "planning/Desert Tomb Expedition - World Layout.json"
One shared frame for the whole route: metres, +y up, right-handed (the three.js default). Origin: the centre of the tomb doorway threshold, on the floor, where area 2 meets area 3. The walker goes in along -z; +x is the walker's right when facing in.
Keep exactly these field names (add fields if you need them, do not rename):
{
  "project", "written", "units": "metres", "up": "+y", "forward_into_site": "-z", "origin",
  "areas": [ {
    "id", "name",
    "bounds": { "min": [x,y,z], "max": [x,y,z] },
    "solids": [ { "name", "kind": "floor|wall|ceiling|pillar|plinth|statue|step|platform|prop|rock|tree|root|water|void",
                  "shape": "box|cylinder", "centre": [x,y,z], "size": [x,y,z], "turn_y_deg", "moves": true|false,
                  "basis": "ESTIMATED|STATED|CHOSEN", "note" } ],
    "openings": [ { "name", "centre": [x,y,z], "width", "height", "leads_to", "basis" } ],
    "path": [ { "p": [x,y,z], "stop_s", "note" } ],
    "fires": [ { "name", "p": [x,y,z], "state": "lit by the walker|burning on arrival" } ],
    "cameras": [ { "picture", "p": [x,y,z], "look_at": [x,y,z], "vfov_deg", "fit" } ]
  } ],
  "choices": [ { "what", "options": [], "recommended", "why" } ]
}
- Sizes come from the World Inventory. Where it gives a range or says ESTIMATED, pick one value and mark it CHOSEN in "basis".
- Where no picture shows a way in, a back wall, a slope or a depth, propose the simplest thing that fits the outline's route order, mark it CHOSEN, and add it to "choices" with your recommendation. I rule on the list. Anything that would change the story, a room or a creature is not yours or mine to choose: list it and I take it to Brandon.
- One camera per accepted picture, placed so that the grey boxes line up with the picture (floor edges, wall corners, the big fixed pieces, the way on). "fit" says in a few words what lines up and what does not.
- The walker path is a line of points at floor level through every area in route order, with the stops the outline asks for. Eye height 1.65 m.
- Area 9 (the escape) runs back through areas 7, 5, 4, 3 and 2. Do not copy their boxes. Give area 9 its own path (the route run backwards and out onto the sand), its own cameras (P12, P13) and a short list of what changes in each reused area during the collapse.
- The scorpion, the blades, the bridge, the ceiling slab, the doors, the mirrors and the lids are solids with "moves": true. Give each its rest position and, in "note", how far it travels.

B. Grey-box check: "spikes/world-layout/" (throwaway test code, not the build)
A small three.js page that loads the JSON and draws the boxes in flat greys by kind. Render to JPEG (quality 92) without a window. This works on a machine with no graphics card: headless Chromium through Playwright with the flags --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist (measured on my machine tonight with three 0.187.0).
Make these sheets and look at each one before you send it:
1. Plan: the whole route from above with a 1 metre grid, area names, sizes, openings and the walker path.
2. Section: the route from the side along the path, so slopes, steps, shafts and ceiling heights read.
3. Camera match, one per accepted picture: the picture, the grey-box view from its camera, and the two laid over each other at half strength.
Pass mark for a camera match: the main lines sit within about 5 percent of the picture width of where the picture has them. If a picture cannot be matched (for example the layout misses already logged), say why and move on. Do not bend the room to fit a bad picture.

C. Written summary: "planning/Desert Tomb Expedition - World Layout.md"
- The plan and section sheets.
- A table of areas: size, walk length in metres, walk time at 1.3 metres a second, stops and their seconds, and the running total. The showcase film is three minutes or less with cuts, so the totals matter.
- The "choices" list in plain words with your recommendation for each.
- What you could not determine.

D. Route-test packs, prepared and not run: "spikes/route-tests/"
When Brandon approves a World Labs Atlas key, the first tests should start within minutes. Read the Atlas documents (index: https://docs.atlas.worldlabs.ai/llms.txt ; also https://docs.atlas.worldlabs.ai/how-to-use-atlas.md , https://docs.atlas.worldlabs.ai/atlas-generate.md , https://docs.atlas.worldlabs.ai/depth-guided-generation.md , https://docs.atlas.worldlabs.ai/atlas-chisel-tutorial.md , https://docs.atlas.worldlabs.ai/posed-images-to-splats.md , https://docs.atlas.worldlabs.ai/splat-best-practices.md , https://docs.atlas.worldlabs.ai/quickstart.md ) and prepare:
- rt1-gallery (picture first): the Gallery of Kings from P08 version C. The accepted picture is the starting view. Atlas works out its depth and camera, then generates the other views, then the splat.
- rt2-burial (boxes first): the burial chamber from your layout boxes, with P10 and P11 as the pictures whose look is to be kept. Render the depth picture for each camera from the grey boxes in the form the Atlas tutorial asks for.
For each pack: a README with the steps in order, the camera list (16 to 24 cameras at 1280x720 in the layout frame: along the walker path in both directions, with about half of each view shared with its neighbour, plus 4 close views where the film camera will come within 1.5 metres of a surface), the exact request files as far as they can be written before a first call, the text prompt, a cost estimate with each price marked STATED and its URL, and a small script that lays all returned views out as one contact sheet so agreement between views can be checked by eye before a splat is paid for. Write down what stays UNKNOWN until a first call (for example how Atlas scene units map to our metres).
Facts I have checked myself (all STATED by the Atlas documents): every view is 1280x720, 720x1280, 960x720 or 528x704; a draft splat costs $0.50 (2 to 32 views, about 30 seconds); a refined splat costs $5 (2 to 512 views, 15 to 30 minutes); failed runs are free; the blockout tool (atlasChisel) takes depth rendered from simple 3D shapes at each camera plus a text prompt and optional context pictures, and "does not guarantee exact geometric reproduction"; a room needs 8 to 16 well-spread views to start; sky, foliage, thin parts, large plain walls and windows are named as weak.

RULINGS that affect the layout
- Fires: the outline wins. The walker lights them. The accepted pictures show each room in its lit state. Mark each fire with its state as the outline has it. Where the outline is silent, mark it "lit by the walker" and list it under choices.
- The layout misses logged at Scene Round 3 (06: the shaft is not black, the closed gold door; 03: the slope does not read, the height of the slab): lay these out as the outline has them, not as the picture shows them, and say so in "fit".
- Where two sources differ on a size (for example the gallery width: 8.8 measured against about 7 in the Look Round 2 brief), choose one, mark it CHOSEN and list it.
- The 14 items under "What could not be determined" in your inventory: those that are layout (door positions, the slope, the shaft depth, hall lengths, the number and order of kings) are yours to propose here. The rest (what a dart does, how the pry bar comes back, whether the disc stays in the door, how messages look) wait for the plan; do not settle them now.

RULES
- Planning data and throwaway test code only. No art, no textures, no sound, no build.
- Label claims MEASURED, STATED or UNKNOWN. Times in Mountain Time. Brief plain writing, flat lists, no emojis, no italics.
- Sheets as JPEG quality 92. Pull before you push. Only the lead pushes. Nothing over 50 MB in git.
- Deliver one chat message with the plan sheet, the section sheet and the camera-match sheets attached, the "choices" list, and what you could not determine. If you finish A to C before D, send A to C first and carry on with D.
- End with exactly: "World Layout delivered to the manager."
