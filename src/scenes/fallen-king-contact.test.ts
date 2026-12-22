import { describe, expect, it } from 'vitest';
import { Vector3, Matrix4 } from 'three';
import { buildLayoutColliders, resolveHorizontalCollision } from './colliders';
import { ESCAPE_FALLEN_KING as pose } from '../world/escape/spec';

describe('the static fallen king in the escape gallery', () => {
  const all = buildLayoutColliders();
  const king = all.find(c => c.name === pose.name)!;
  const centre = new Vector3(...pose.centre);
  const rotation = new Matrix4().makeRotationY(pose.turnYDeg * Math.PI / 180);
  const touch = (x: number, z: number, active: boolean) =>
    resolveHorizontalCollision(x, -3.5, z, 0.2, 1.65, [{ ...king, active }]).collidedWith;
  for (const sign of [-1, 1]) {
    it('blocks the drawn end, not its mirror, sign ' + sign, () => {
      const end = new Vector3(sign * king.size[0] / 2, 0, 0).applyMatrix4(rotation).add(centre);
      expect(touch(end.x, end.z, true)).toContain(pose.name);
      expect(touch(end.x, centre.z * 2 - end.z, true)).toEqual([]);
      expect(touch(end.x, end.z, false)).toEqual([]);
    });
  }
  it('changes no other indoor obstacle or animated statue and stays escape-only', () => {
    expect(all.filter(c => c.drawnYaw && c.unit !== 'camp').map(c => c.name)).toEqual([pose.name]);
    expect(all.filter(c => c.drawnYaw && c.unit === 'camp')).toHaveLength(9); // the two bent banks and, by Rulings 538my and 538nc, seven camp props
    expect(king.escapeOnly).toBe(true);
    expect(king.active).toBe(false);
  });
});
