"""Camera maths for Atlas cameras. One module, numpy only.

Conventions (STATED: https://docs.atlas.worldlabs.ai/cameras-and-posed-images.md):
- extrinsics are CAMERA-TO-WORLD: world position + XYZW unit quaternion.
- coordinateSystem "rub": camera axes right, up, back (looks along -Z; three.js).
  coordinateSystem "rdf": camera axes right, down, forward (looks along +Z; OpenCV).
- intrinsics fx, fy, cx, cy in pixels; pixel (0,0) is the top-left corner, +x right, +y down.
- depth is distance along the viewing axis (planar z), not along the ray.
- world is Y-up for "rub" (gravity-levelled by images2PosedRGBD).
"""
import math
import numpy as np

FLIP_YZ = np.diag([1.0, -1.0, -1.0])  # rub camera axes <-> rdf camera axes


def quat_to_mat(q):
    x, y, z, w = [float(v) for v in q]
    n = math.sqrt(x * x + y * y + z * z + w * w)
    x, y, z, w = x / n, y / n, z / n, w / n
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ])


def mat_to_quat(m):
    m = np.asarray(m, dtype=float)
    t = m[0, 0] + m[1, 1] + m[2, 2]
    if t > 0:
        s = math.sqrt(t + 1.0) * 2
        w, x, y, z = 0.25 * s, (m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = math.sqrt(1.0 + m[0, 0] - m[1, 1] - m[2, 2]) * 2
        w, x, y, z = (m[2, 1] - m[1, 2]) / s, 0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s
    elif m[1, 1] > m[2, 2]:
        s = math.sqrt(1.0 + m[1, 1] - m[0, 0] - m[2, 2]) * 2
        w, x, y, z = (m[0, 2] - m[2, 0]) / s, (m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s
    else:
        s = math.sqrt(1.0 + m[2, 2] - m[0, 0] - m[1, 1]) * 2
        w, x, y, z = (m[1, 0] - m[0, 1]) / s, (m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s
    q = np.array([x, y, z, w])
    q /= np.linalg.norm(q)
    if q[3] < 0:
        q = -q
    return [float(v) for v in q]


def rot_rub(extrinsics):
    """3x3 camera-to-world rotation whose columns are the camera's right, up, back axes."""
    r = quat_to_mat(extrinsics["quaternion"])
    cs = extrinsics.get("coordinateSystem", "rub")
    if cs == "rub":
        return r
    if cs == "rdf":
        return r @ FLIP_YZ
    raise ValueError(f"unknown coordinateSystem {cs!r}")


def to_convention(extrinsics, cs):
    """Same physical camera, expressed in convention cs ('rub' or 'rdf'). World frame unchanged."""
    r = rot_rub(extrinsics)
    if cs == "rdf":
        r = r @ FLIP_YZ
    elif cs != "rub":
        raise ValueError(cs)
    return {"position": [float(v) for v in extrinsics["position"]], "quaternion": mat_to_quat(r), "coordinateSystem": cs}


def make_extrinsics(position, r_rub):
    return {"position": [float(v) for v in position], "quaternion": mat_to_quat(r_rub), "coordinateSystem": "rub"}


def world_to_cam_rub(camera, pts):
    """World points (N,3) -> points in the camera's rub axes (x right, y up, z back)."""
    pts = np.atleast_2d(np.asarray(pts, dtype=float))
    r = rot_rub(camera["extrinsics"])
    t = np.asarray(camera["extrinsics"]["position"], dtype=float)
    return (pts - t) @ r  # row-vector form of r.T @ (p - t)


def project(camera, pts):
    """World points -> (N,2) pixel coordinates (top-left origin) and (N,) depth along the viewing axis."""
    pc = world_to_cam_rub(camera, pts)
    k = camera["intrinsics"]
    z = -pc[:, 2]
    with np.errstate(divide="ignore", invalid="ignore"):
        u = k["cx"] + k["fx"] * pc[:, 0] / z
        v = k["cy"] - k["fy"] * pc[:, 1] / z
    return np.stack([u, v], axis=1), z


def unproject(camera, uv, z):
    """Pixels (N,2) + planar depth (N,) -> world points (N,3)."""
    uv = np.atleast_2d(np.asarray(uv, dtype=float))
    z = np.atleast_1d(np.asarray(z, dtype=float))
    k = camera["intrinsics"]
    pc = np.stack([(uv[:, 0] - k["cx"]) / k["fx"] * z, -(uv[:, 1] - k["cy"]) / k["fy"] * z, -z], axis=1)
    r = rot_rub(camera["extrinsics"])
    return pc @ r.T + np.asarray(camera["extrinsics"]["position"], dtype=float)


def hfov_deg(k):
    return math.degrees(2 * math.atan(k["width"] / (2 * k["fx"])))


def vfov_deg(k):
    return math.degrees(2 * math.atan(k["height"] / (2 * k["fy"])))


def yaw_right_mat(deg):
    """Rotation about world +Y that turns a rub camera to its RIGHT by deg (a negative rotation about +Y)."""
    a = math.radians(-deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def pitch_up_mat(deg):
    """Rotation about the camera's own right axis (local +X) that tilts the view UP by deg."""
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def look_at_rub(position, target, up=(0, 1, 0)):
    p, t, up = (np.asarray(v, dtype=float) for v in (position, target, up))
    back = p - t
    back /= np.linalg.norm(back)
    right = np.cross(up, back)
    right /= np.linalg.norm(right)
    upv = np.cross(back, right)
    return np.stack([right, upv, back], axis=1)


def heading_axes(camera):
    """Horizontal forward and right unit vectors of a camera in a Y-up world, and its pitch (deg, up positive)."""
    r = rot_rub(camera["extrinsics"])
    fwd = -r[:, 2]
    pitch = math.degrees(math.asin(max(-1.0, min(1.0, fwd[1]))))
    f = np.array([fwd[0], 0.0, fwd[2]])
    f /= np.linalg.norm(f)
    right = np.cross(f, np.array([0.0, 1.0, 0.0]))
    return f, right, pitch


def resize_intrinsics(k, new_w, new_h, crop_x0=0.0, crop_y0=0.0):
    sx, sy = new_w / k["width"], new_h / k["height"]
    return {"fx": k["fx"] * sx, "fy": k["fy"] * sy, "cx": k["cx"] * sx - crop_x0, "cy": k["cy"] * sy - crop_y0,
            "width": int(new_w), "height": int(new_h)}


def projection_matrix(k, near, far):
    """4x4 OpenGL/three.js projection matrix (row-major numpy array) that reproduces the pinhole
    intrinsics exactly, including fx != fy and an off-centre principal point."""
    w, h = k["width"], k["height"]
    return np.array([
        [2 * k["fx"] / w, 0, (w - 2 * k["cx"]) / w, 0],
        [0, 2 * k["fy"] / h, (2 * k["cy"] - h) / h, 0],
        [0, 0, -(far + near) / (far - near), -2 * far * near / (far - near)],
        [0, 0, -1, 0],
    ])


def to_three(camera, near=0.05, far=500.0, render_width=None, render_height=None):
    """three.js PerspectiveCamera description for an Atlas camera.

    Use either (a) fov/aspect/viewOffset with camera.setViewOffset(*viewOffset), or
    (b) projectionMatrixColumnMajor with camera.projectionMatrix.fromArray(...) and
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(). (b) is exact for any intrinsics;
    (a) is exact for any intrinsics too, PROVIDED camera.aspect is set again AFTER setViewOffset(), which overwrites it with fullWidth/fullHeight (MEASURED 1 Dec 2026 with score/box_test.py). render_width/height scale the intrinsics to another raster of the same aspect.
    """
    k = dict(camera["intrinsics"])
    if render_width and render_height:
        k = resize_intrinsics(k, render_width, render_height)
    ex = to_convention(camera["extrinsics"], "rub")
    w, h = k["width"], k["height"]
    p = projection_matrix(k, near, far)
    return {
        "position": ex["position"],
        "quaternionXYZW": ex["quaternion"],
        "fovYDeg": vfov_deg(k),
        "aspect": (w * k["fy"]) / (h * k["fx"]),
        "near": near, "far": far,
        "width": w, "height": h,
        # camera.setViewOffset(fullWidth, fullHeight, x, y, width, height); zero offsets when cx, cy are centred
        "viewOffset": [w, h, w / 2 - k["cx"], h / 2 - k["cy"], w, h],
        "principalShiftPx": [k["cx"] - w / 2, k["cy"] - h / 2],
        "projectionMatrixColumnMajor": [float(v) for v in p.T.reshape(-1)],
        "intrinsics": k,
    }
