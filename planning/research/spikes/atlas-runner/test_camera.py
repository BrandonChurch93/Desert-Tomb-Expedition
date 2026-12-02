"""Unit tests for camera.py. Run: python3 -m unittest -v test_camera"""
import math, unittest
import numpy as np
import camera as C

K = {"fx": 900.0, "fy": 900.0, "cx": 640.0, "cy": 360.0, "width": 1280, "height": 720}
K_OFF = {"fx": 870.0, "fy": 910.0, "cx": 601.5, "cy": 388.25, "width": 1280, "height": 720}


def cam(pos=(0, 0, 0), q=(0, 0, 0, 1), cs="rub", k=K):
    return {"extrinsics": {"position": list(pos), "quaternion": list(q), "coordinateSystem": cs}, "intrinsics": dict(k)}


class T(unittest.TestCase):
    def test_doc_hfov_example(self):
        # STATED: "A 1280-wide camera with fx of 762 sees 80 deg" (cameras-and-posed-images.md)
        self.assertAlmostEqual(C.hfov_deg({"fx": 762, "width": 1280}), 80.0, delta=0.1)

    def test_doc_yaw_right_example(self):
        # STATED: a rub camera turned 30 deg to the right has quaternion [0, -0.2588, 0, 0.9659]
        q = C.mat_to_quat(C.yaw_right_mat(30))
        np.testing.assert_allclose(q, [0, -0.2588, 0, 0.9659], atol=1e-4)
        # and a point to the right of the old view centre now sits at the image centre
        c = cam(q=q)
        p = [math.sin(math.radians(30)) * 5, 0, -math.cos(math.radians(30)) * 5]
        uv, z = C.project(c, [p])
        np.testing.assert_allclose(uv[0], [640, 360], atol=1e-6); self.assertAlmostEqual(z[0], 5.0, places=6)

    def test_quat_roundtrip(self):
        rng = np.random.default_rng(1)
        for _ in range(200):
            q = rng.normal(size=4); q /= np.linalg.norm(q)
            if q[3] < 0: q = -q
            np.testing.assert_allclose(C.mat_to_quat(C.quat_to_mat(q)), q, atol=1e-9)

    def test_identity_rub_axes(self):
        c = cam()
        uv, z = C.project(c, [[0, 0, -2], [1, 0, -2], [0, 1, -2]])
        np.testing.assert_allclose(uv, [[640, 360], [1090, 360], [640, -90]], atol=1e-9)  # +x right, +y world up = smaller v
        np.testing.assert_allclose(z, [2, 2, 2])

    def test_identity_rdf_axes(self):
        c = cam(cs="rdf")  # looks along +Z, y down
        uv, z = C.project(c, [[0, 0, 2], [1, 0, 2], [0, 1, 2]])
        np.testing.assert_allclose(uv, [[640, 360], [1090, 360], [640, 810]], atol=1e-9)
        np.testing.assert_allclose(z, [2, 2, 2])

    def test_rub_rdf_same_pixels(self):
        rng = np.random.default_rng(2)
        for _ in range(50):
            q = rng.normal(size=4); q /= np.linalg.norm(q)
            a = cam(pos=rng.normal(size=3), q=q, k=K_OFF)
            b = {"extrinsics": C.to_convention(a["extrinsics"], "rdf"), "intrinsics": a["intrinsics"]}
            self.assertEqual(b["extrinsics"]["coordinateSystem"], "rdf")
            back = {"extrinsics": C.to_convention(b["extrinsics"], "rub"), "intrinsics": a["intrinsics"]}
            pts = rng.normal(size=(20, 3)) * 4
            ua, za = C.project(a, pts); ub, zb = C.project(b, pts); uc, zc = C.project(back, pts)
            m = za > 0.1
            np.testing.assert_allclose(ua[m], ub[m], atol=1e-6); np.testing.assert_allclose(za, zb, atol=1e-9)
            np.testing.assert_allclose(ua[m], uc[m], atol=1e-6)

    def test_project_unproject(self):
        rng = np.random.default_rng(3)
        q = rng.normal(size=4); q /= np.linalg.norm(q)
        c = cam(pos=[1, 2, 3], q=q, k=K_OFF)
        uv = rng.uniform([0, 0], [1280, 720], size=(100, 2)); z = rng.uniform(0.5, 30, size=100)
        p = C.unproject(c, uv, z)
        uv2, z2 = C.project(c, p)
        np.testing.assert_allclose(uv2, uv, atol=1e-6); np.testing.assert_allclose(z2, z, atol=1e-9)

    def test_doc_unprojection_formula(self):
        # STATED: rub point at pixel (u,v), depth z is ((u-cx)/fx*z, -(v-cy)/fy*z, -z) in camera axes
        c = cam(k=K_OFF)
        p = C.unproject(c, [[100, 50]], [7.0])[0]
        np.testing.assert_allclose(p, [(100 - 601.5) / 870 * 7, -(50 - 388.25) / 910 * 7, -7])

    def test_look_at(self):
        r = C.look_at_rub([3, 1.6, 4], [0, 1.0, -2])
        c = {"extrinsics": C.make_extrinsics([3, 1.6, 4], r), "intrinsics": K}
        uv, z = C.project(c, [[0, 1.0, -2]])
        np.testing.assert_allclose(uv[0], [640, 360], atol=1e-6); self.assertGreater(z[0], 0)
        self.assertAlmostEqual(np.linalg.det(r), 1.0, places=9)
        self.assertGreater(r[1, 1], 0)  # up stays up

    def test_projection_matrix_matches_project(self):
        rng = np.random.default_rng(4)
        for k in (K, K_OFF):
            q = rng.normal(size=4); q /= np.linalg.norm(q)
            c = cam(pos=[0.3, 1.5, -2], q=q, k=k)
            t = C.to_three(c, near=0.1, far=100)
            P = np.array(t["projectionMatrixColumnMajor"]).reshape(4, 4).T
            pts = C.unproject(c, rng.uniform([0, 0], [1280, 720], size=(50, 2)), rng.uniform(0.5, 50, size=50))
            pc = C.world_to_cam_rub(c, pts)
            clip = np.c_[pc, np.ones(len(pc))] @ P.T
            ndc = clip[:, :3] / clip[:, 3:4]
            u = (ndc[:, 0] + 1) / 2 * k["width"]; v = (1 - ndc[:, 1]) / 2 * k["height"]
            uv, _ = C.project(c, pts)
            np.testing.assert_allclose(np.c_[u, v], uv, atol=1e-6)
            self.assertTrue(np.all(np.abs(ndc[:, 2]) <= 1))

    def test_to_three_centred(self):
        t = C.to_three(cam(), render_width=2720, render_height=1530)
        self.assertAlmostEqual(t["fovYDeg"], math.degrees(2 * math.atan(360 / 900)), places=9)
        self.assertAlmostEqual(t["aspect"], 1280 / 720, places=9)
        self.assertEqual(t["viewOffset"], [2720, 1530, 0.0, 0.0, 2720, 1530])
        self.assertAlmostEqual(t["intrinsics"]["fx"], 900 * 2.125)

    def test_view_offset_shift(self):
        t = C.to_three(cam(k=K_OFF))
        self.assertAlmostEqual(t["viewOffset"][2], 640 - 601.5); self.assertAlmostEqual(t["viewOffset"][3], 360 - 388.25)

    def test_resize_and_crop(self):
        k = C.resize_intrinsics({"fx": 1200, "fy": 1200, "cx": 960, "cy": 540, "width": 1920, "height": 1080}, 1280, 720)
        self.assertEqual((k["fx"], k["cx"], k["cy"]), (800, 640, 360))
        k2 = C.resize_intrinsics(K, 1280, 720, crop_x0=10, crop_y0=5)
        self.assertEqual((k2["cx"], k2["cy"]), (630, 355))

    def test_heading_and_pitch(self):
        r = C.yaw_right_mat(90) @ C.pitch_up_mat(10)
        c = {"extrinsics": C.make_extrinsics([0, 0, 0], r), "intrinsics": K}
        f, right, pitch = C.heading_axes(c)
        np.testing.assert_allclose(f, [1, 0, 0], atol=1e-9)      # turned right from -Z to +X
        np.testing.assert_allclose(right, [0, 0, 1], atol=1e-9)
        self.assertAlmostEqual(pitch, 10.0, places=6)


if __name__ == "__main__":
    unittest.main()
