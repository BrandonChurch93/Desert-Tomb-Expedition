"""diff32cam.py: the pass frames' camera (walk32.mjs --z0 -74.0 --y -1.85) added to fistlum29's cameras as pass:<frame>"""
import fistlum29
_c = fistlum29.cam_of
def _cam(c):
    if c.startswith('pass:'): return [0.0, -1.85, -74.0 - 1.3 * 5 / 60 * int(c.split(':')[1])], [-3.55, -1.0, -75.4], 61.84
    return _c(c)
if fistlum29.cam_of.__name__ != '_cam': fistlum29.cam_of = _cam
