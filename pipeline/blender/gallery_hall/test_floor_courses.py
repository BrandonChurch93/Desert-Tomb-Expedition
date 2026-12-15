"""Assertion test for Area 7 floor course-row parameterization (Ruling 493a).

Fails if:
1. DEFAULT_COURSE_YS drifts from the shipped irregular rows (0, 168, 410, 594, 824).
2. The default generated floor_orm, floor_normal, or floor_albedo drifts from
   (0, 168, 410, 594, 824) in the exposed aisle (x = 700..1348).
3. Passing a custom course_ys parameter fails to move the generated joint rows.
"""
import os
import sys
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import remake_floor_orm as floor_orm
import remake_floor_normal as floor_normal
import remake_floor_albedo as floor_albedo

SHIPPED_ROWS = (0, 168, 410, 594, 824)


def detect_joint_rows_from_signal(sig, expected_rows, mode='min', half_win=12):
    H = len(sig)
    hits = []
    for y0 in expected_rows:
        win = [(y0 + d) % H for d in range(-half_win, half_win + 1)]
        vals = [sig[y] for y in win]
        best = win[int(np.argmin(vals) if mode == 'min' else np.argmax(vals))]
        hits.append(best)
    return tuple(hits)


def circular_dist(a, b, period=1024):
    d = abs(a - b) % period
    return min(d, period - d)


def main():
    assert floor_orm.DEFAULT_COURSE_YS == SHIPPED_ROWS, (
        f'DEFAULT_COURSE_YS drifted: {floor_orm.DEFAULT_COURSE_YS} != {SHIPPED_ROWS}'
    )
    assert floor_albedo.COURSE_YS == SHIPPED_ROWS, (
        f'remake_floor_albedo.COURSE_YS drifted: {floor_albedo.COURSE_YS} != {SHIPPED_ROWS}'
    )

    # 1. Default ORM joint rows (AO trough) must reproduce SHIPPED_ROWS exactly (<= 1 px)
    orm_arr = floor_orm.generate().astype(np.float32)
    orm_ao = orm_arr[:, 700:1348, 0].mean(axis=1)
    orm_rows = detect_joint_rows_from_signal(orm_ao, SHIPPED_ROWS, mode='min')
    for got, exp in zip(orm_rows, SHIPPED_ROWS):
        assert circular_dist(got, exp) <= 1, f'floor_orm row drifted: got {orm_rows}, expected {SHIPPED_ROWS}'

    # 2. Default normal joint rows (bevel gradient zero-crossing midpoint) must match SHIPPED_ROWS (<= 1 px)
    nrm_arr = floor_normal.generate().astype(np.float32)
    ny = nrm_arr[:, 700:1348, 1].mean(axis=1) - 128.0
    # Signed ny crosses from negative (above joint) to positive (below joint) at the joint center
    nrm_rows = []
    for exp in SHIPPED_ROWS:
        win = [(exp + d) % 1024 for d in range(-8, 9)]
        # Max |ny[y+2] - ny[y-2]| peaks right at the joint center
        grad = [abs(ny[(y + 2) % 1024] - ny[(y - 2) % 1024]) for y in win]
        nrm_rows.append(win[int(np.argmax(grad))])
    nrm_rows = tuple(nrm_rows)
    for got, exp in zip(nrm_rows, SHIPPED_ROWS):
        assert circular_dist(got, exp) <= 1, f'floor_normal row drifted: got {nrm_rows}, expected {SHIPPED_ROWS}'

    # 3. Default base albedo joint rows (luma trough) must match SHIPPED_ROWS (<= 1 px)
    alb_arr, _ = floor_albedo.build_base_floor()
    alb_luma = alb_arr.astype(np.float32)[:, 700:1348, :].mean(axis=(1, 2))
    alb_rows = detect_joint_rows_from_signal(alb_luma, SHIPPED_ROWS, mode='min')
    for got, exp in zip(alb_rows, SHIPPED_ROWS):
        assert circular_dist(got, exp) <= 1, f'floor_albedo row drifted: got {alb_rows}, expected {SHIPPED_ROWS}'

    # 4. Custom course_ys parameter must actually move the generated rows
    custom_rows = (0, 200, 450, 700, 900)
    orm_custom = floor_orm.generate(course_ys=custom_rows, course_xs=None).astype(np.float32)
    custom_ao = orm_custom[:, 700:1348, 0].mean(axis=1)
    got_custom = detect_joint_rows_from_signal(custom_ao, custom_rows, mode='min')
    for got, exp in zip(got_custom, custom_rows):
        assert circular_dist(got, exp) <= 1, f'custom course_ys failed: got {got_custom}, expected {custom_rows}'

    print(
        f'PASS test_floor_courses: default_orm={orm_rows} default_normal={nrm_rows} '
        f'default_albedo={alb_rows} custom_orm={got_custom}'
    )


if __name__ == '__main__':
    main()
