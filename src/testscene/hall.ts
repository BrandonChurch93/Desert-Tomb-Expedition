// The hall of the heavy test scene. Every size and place is read by code from world/layout.json:
// the gallery of kings (area 7). Nothing here ships; nothing here repeats a number of the layout.
import layout from '../../world/layout.json';

export type Vec3 = [number, number, number];
export interface Solid { name: string; kind: string; shape: string; centre: Vec3; size: Vec3 }
export interface Hall {
  areaId: string;
  name: string;
  min: Vec3;
  max: Vec3;
  floorY: number;
  width: number;
  height: number;
  length: number;
  solids: Solid[];
  kings: Solid[];
  plinths: Solid[];
  pillars: Solid[];
  torchIrons: Solid[];
  ceilings: Solid[];
  walls: Solid[];
  floor: Solid;
  /** The sixteen fires, in the order they are lit in the test take: nearest the door first, left then right. */
  fires: { name: string; p: Vec3 }[];
}

export function readHall(): Hall {
  const area = (layout as any).areas.find((a: any) => a.unit === 'gallery');
  if (!area) throw new Error('world/layout.json has no area whose unit is "gallery"');
  const solids: Solid[] = area.solids.map((s: any) => ({ name: s.name, kind: s.kind, shape: s.shape, centre: s.centre, size: s.size }));
  const min: Vec3 = area.bounds.min, max: Vec3 = area.bounds.max;
  const kind = (k: string) => solids.filter((s) => s.kind === k);
  const fires = (area.fires as any[]).map((f) => ({ name: f.name as string, p: f.p as Vec3 }));
  // Nearest the door from the key room first (the door is at the bound with the larger z), left before right.
  fires.sort((a, b) => (b.p[2] - a.p[2]) || (a.p[0] - b.p[0]));
  const floor = kind('floor')[0];
  if (!floor) throw new Error('world/layout.json, gallery: no floor solid');
  return {
    areaId: String(area.id), name: area.name, min, max,
    floorY: area.floor_level,
    width: max[0] - min[0], height: max[1] - min[1], length: max[2] - min[2],
    solids,
    kings: kind('statue'), plinths: kind('plinth'), pillars: kind('pillar'),
    torchIrons: solids.filter((s) => s.kind === 'prop' && /torch/i.test(s.name)),
    ceilings: kind('ceiling'), walls: kind('wall'), floor,
    fires,
  };
}
