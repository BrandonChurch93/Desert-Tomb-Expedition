// Active built-asset manifest for Walker Hands and Carried Tools.
export const HANDS_BUILT_ASSETS: Readonly<Record<string, readonly string[]>> = {
  'hands.walker-hands': [
    '/assets/hands/hand_left.glb',
    '/assets/hands/hand_right.glb',
    '/assets/hands/hands_albedo.png',
    '/assets/hands/hands_normal.png',
    '/assets/hands/hands_orm.png',
  ],
  'hands.in-the-hand-torch': [
    '/assets/tools/torch/torch.glb',
    '/assets/tools/torch/maps/torch_albedo.png',
    '/assets/tools/torch/maps/torch_normal.png',
    '/assets/tools/torch/maps/torch_orm.png',
    '/assets/shared/flame/flame_tongue.png',
    '/assets/shared/flame/flame_glow.png',
    '/assets/shared/flame/flame_smoke.png',
  ],
  'hands.in-the-hand-pry-bar': [
    '/assets/tools/prybar/prybar.glb',
    '/assets/tools/prybar/maps/prybar_albedo.png',
    '/assets/tools/prybar/maps/prybar_normal.png',
    '/assets/tools/prybar/maps/prybar_orm.png',
  ],
  'hands.in-the-hand-bronze-sun-disc': [
    '/assets/tools/disc/disc.glb',
    '/assets/tools/disc/maps/disc_albedo.png',
    '/assets/tools/disc/maps/disc_normal.png',
    '/assets/tools/disc/maps/disc_orm.png',
  ],
  'hands.in-the-hand-brush': [
    '/assets/props/brush.glb',
    '/assets/props/brush_albedo.png',
    '/assets/props/brush_normal.png',
    '/assets/props/brush_orm.png',
  ],
  'hands.in-the-hand-key': [
    '/assets/mechanisms/tomb_key.glb',
    '/assets/mechanisms/tomb_key_albedo.webp',
    '/assets/mechanisms/tomb_key_normal.webp',
    '/assets/mechanisms/tomb_key_orm.webp',
  ],
  'hands.in-the-hand-gold-burial-mask': [
    '/assets/burial/mask/mask.glb',
    '/assets/burial/mask/mask_albedo.png',
    '/assets/burial/mask/mask_normal.png',
    '/assets/burial/mask/mask_orm.png',
  ],
  'hands.in-the-hand-gold-scorpion-jewel': [
    '/assets/props/scarab_relic.glb',
    '/assets/props/scarab_relic_albedo.png',
    '/assets/props/scarab_relic_normal.png',
    '/assets/props/scarab_relic_orm.png',
  ],
  'hands.canvas-satchel': [
    '/assets/hands/canvas_satchel.glb',
    '/assets/hands/canvas_satchel_albedo.webp',
    '/assets/hands/canvas_satchel_normal.webp',
    '/assets/hands/canvas_satchel_orm.webp',
  ],
  'ramp.iron-wall-holders-for-the-walker-s-own-torch': [
    '/assets/hands/torch_holder_standing.glb',
    '/assets/hands/torch_holder_wall.glb',
    '/assets/hands/torch_holder_stake.glb',
    '/assets/hands/holder_iron_albedo.webp',
    '/assets/hands/holder_iron_normal.webp',
    '/assets/hands/holder_iron_orm.webp',
  ],
} as const;
