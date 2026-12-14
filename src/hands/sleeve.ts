import { BufferGeometry, Mesh, Vector3 } from 'three';

// Metres in the authored MPFB canvas mesh: +Z runs from wrist to elbow.
// The cuff and its tight creases end at 15 cm. Only the loose rear panel
// needs to continue down the forearm; a cap here reads as a cut-off arm.
const PANEL_START = 0.15;
const PANEL_LENGTH = 0.07;
const EXTRA_LENGTH = 0.16;
const UV_PER_METRE = 1 / 0.14;
const SKIN_TUCK_START_Z = 0.115;
const SKIN_TUCK_RAMP_Z = 0.045;
const SKIN_TUCK_SCALE = 0.55;

/**
 * Tuck forearm skin vertices strictly behind the wrist cuff opening (z > 0.115 m)
 * inward toward the forearm centerline so skin never pokes through the stretched
 * canvas sleeve panel (left or right) at wide FOV or camp-walk poses.
 */
export function tuckForearmSkinUnderSleeve(geometry: BufferGeometry): void {
  if (geometry.userData.forearmSkinTucked) return;
  const pos = geometry.getAttribute('position');
  if (!pos) return;
  let cx = 0;
  let cy = 0;
  let nCount = 0;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) > SKIN_TUCK_START_Z) {
      cx += pos.getX(i);
      cy += pos.getY(i);
      nCount++;
    }
  }
  if (nCount === 0) {
    geometry.userData.forearmSkinTucked = true;
    return;
  }
  cx /= nCount;
  cy /= nCount;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z <= SKIN_TUCK_START_Z) continue;
    const t = Math.min(1, (z - SKIN_TUCK_START_Z) / SKIN_TUCK_RAMP_Z);
    const smooth = t * t * (3 - 2 * t);
    const scale = 1 - (1 - SKIN_TUCK_SCALE) * smooth;
    pos.setX(i, cx + (pos.getX(i) - cx) * scale);
    pos.setY(i, cy + (pos.getY(i) - cy) * scale);
  }
  pos.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.userData.forearmSkinTucked = true;
}

/** Tailor the loaded canvas once, without changing its wrist, topology or skin weights. */
export function fitExplorerSleeve(geometry: BufferGeometry): void {
  if (geometry.userData.explorerSleeveFitted) return;
  const pos = geometry.getAttribute('position'), normal = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  if (!pos || !normal || !uv) return;
  const n = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z <= PANEL_START + 1e-6) continue;
    const t = (z - PANEL_START) / PANEL_LENGTH;
    const extension = EXTRA_LENGTH * t * t;
    pos.setZ(i, z + extension);
    // Inverse transpose of the longitudinal stretch preserves the authored
    // smooth normals at the UV seam. Keep the weave the same physical size.
    n.fromBufferAttribute(normal, i);
    n.z /= 1 + 2 * EXTRA_LENGTH * t / PANEL_LENGTH;
    n.normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    uv.setY(i, uv.getY(i) + extension * UV_PER_METRE);
  }
  pos.needsUpdate = normal.needsUpdate = uv.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.userData.explorerSleeveFitted = true;
}

const desktopPanels = new WeakMap<BufferGeometry, BufferGeometry>();

/** The ordinary first-person reach needs cloth behind the camera edge. Borrow
 * a tailored geometry, not another mesh; film and XR keep the original cut. */
export function desktopSleevePanel(mesh: Mesh): BufferGeometry {
  const fitted = mesh.geometry;
  const cached = desktopPanels.get(fitted);
  if (cached) return cached;
  const panel = fitted.clone(), p = panel.getAttribute('position');
  const uv = panel.getAttribute('uv'), n = panel.getAttribute('normal');
  const end = PANEL_START + PANEL_LENGTH + EXTRA_LENGTH;
  const extra = .55, span = end - PANEL_START, v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    if (z <= PANEL_START + 1e-6) continue;
    const t = (z - PANEL_START) / span, dz = extra*t*t;
    p.setZ(i, z + dz);
    v.fromBufferAttribute(n, i); v.z /= 1 + 2*extra*t/span; v.normalize();
    n.setXYZ(i, v.x, v.y, v.z); uv.setY(i, uv.getY(i) + dz*UV_PER_METRE);
  }
  panel.computeBoundingBox(); panel.computeBoundingSphere();
  desktopPanels.set(fitted, panel);
  fitted.addEventListener('dispose', () => { desktopPanels.delete(fitted); panel.dispose(); });
  return panel;
}
