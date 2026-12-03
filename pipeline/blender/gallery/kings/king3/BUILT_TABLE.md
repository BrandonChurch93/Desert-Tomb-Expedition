# King 3: the sheet against the built figure

Sheet numbers: `sheet_table.json` (`measure_sheet.py`). Built numbers: measured from the mesh by `build_king3.py`.
Fractions of H (soles to the crown's top; built H = 3.5 m).

| what | sheet | built | built - sheet |
|---|---|---|---|
| crown_top_y | 1.0 | 1.0 | +0.0000 |
| soles_y | - | 0.0 | |
| ray_span_w | 0.2895 | 0.2895 | +0.0000 |
| ray_tip_radius(from_fan_centre) | 0.1528 | 0.1528 | +0.0000 |
| ray_count | 17 | 17 | +0.0000 |
| head_w(helmet_with_flaps) | 0.1131 | 0.1132 | +0.0001 |
| crown_base_y(helmet_brow_edge) | 0.822 | 0.8214 | -0.0006 |
| helmet_top_y | - | 0.886 | |
| helmet_flap_bottom_y | - | 0.7325 | |
| eyes_y | 0.7998 | 0.7996 | -0.0002 |
| chin_y | 0.7265 | 0.7237 | -0.0028 |
| collar_top_y(centre) | 0.6883 | 0.6764 | -0.0119 |
| collar_bottom_y(centre, first teal) | 0.6707 | 0.6701 | -0.0006 |
| robe_neckline_top_y(straps) | 0.6975 | 0.6929 | -0.0046 |
| hem_bottom_y | 0.0764 | 0.0764 | +0.0000 |
| teal_bottom_y | 0.0863 | 0.0868 | +0.0005 |
| robe_outline_w_at_0.10H | 0.1581 | 0.1586 | +0.0005 |
| robe_outline_w_at_0.15H | 0.1772 | 0.179 | +0.0018 |
| robe_outline_w_at_0.20H | 0.1849 | 0.186 | +0.0011 |
| robe_outline_w_at_0.25H | 0.1849 | 0.1929 | +0.0080 |
| robe_outline_w_at_0.30H | 0.2002 | 0.1999 | -0.0003 |
| robe_outline_w_at_0.35H | 0.2162 | 0.2167 | +0.0005 |
| robe_outline_w_at_0.40H | 0.2193 | 0.2191 | -0.0002 |
| robe_outline_w_at_0.44H | 0.2086 | 0.2177 | +0.0091 |
| robe_w_at_0.60H(chest) | 0.1833 | 0.1834 | +0.0001 |
| robe_w_at_hem | 0.1383 | 0.1586 | +0.0203 |
| feet_w(both) | 0.1841 | 0.182 | -0.0021 |
| elbow_span_w(widest) | 0.3736 | 0.3725 | -0.0011 |
| elbow_y(widest_row, viewer_left/right) | [0.5248, 0.5241] | [0.5286, 0.5269] | |
| shoulder_top_y(viewer_left/right) | [0.6684, 0.6677] | [0.668, 0.668] | |
| shoulder_w(at 0.02H below shoulder top) | 0.3193 | 0.3178 | -0.0015 |
| upper_arm_w(viewer_right, mid) | 0.0947 | 0.0942 | -0.0005 |
| upper_arm_w_own(viewer_right, mid) | - | 0.1347 | |
| upper_arm_w(viewer_left, mid) | 0.0817 | 0.0942 | +0.0125 |
| upper_arm_w_own(viewer_left, mid) | - | 0.1347 | |
| fist_h(viewer_right) | 0.0867 | 0.0871 | +0.0004 |
| fist_top_y(viewer_right) | 0.5768 | 0.5765 | -0.0003 |
| fist_bottom_y(viewer_right) | 0.4885 | 0.4894 | +0.0009 |
| fist_w(viewer_right) | - | 0.0754 | |
| fist_centre_x_off(viewer_right) | - | 0.0868 | |
| finger_thick(viewer_right, middle finger's second segment) | - | 0.0306 | |
| fist_h(viewer_left) | 0.089 | 0.087 | -0.0020 |
| fist_top_y(viewer_left) | 0.568 | 0.5669 | -0.0011 |
| fist_bottom_y(viewer_left) | 0.4771 | 0.4799 | +0.0028 |
| fist_w(viewer_left) | - | 0.0912 | |
| fist_centre_x_off(viewer_left) | - | -0.0481 | |
| finger_thick(viewer_left, middle finger's second segment) | - | 0.0307 | |
| mace_head_w | 0.0657 | 0.0656 | -0.0001 |
| mace_head_top_y(with_knob) | 0.7639 | 0.7624 | -0.0015 |
| mace_head_centre_x_off | -0.0944 | -0.0944 | +0.0000 |
| mace_lower_end_y(by eye) | 0.466 | 0.4636 | -0.0024 |
| mace_lower_end_x_off(by eye) | -0.0157 | -0.0157 | +0.0000 |
| mace_shaft_lean_deg(by eye ends; top toward viewer left) | 17.0 | 17.1 | +0.1000 |
| spear_tip_y | 0.8167 | 0.8167 | +0.0000 |
| spear_tip_x_off | 0.1341 | 0.1341 | +0.0000 |
| spear_blade_w(max) | 0.0481 | 0.0505 | +0.0024 |
| spear_lean_deg(from vertical, top toward viewer right) | 9.18 | 11.43 | +2.2500 |
| spear_lower_end_y(by eye) | 0.0267 | 0.0009 | -0.0258 |
| spear_shaft_w(perpendicular) | 0.0183 | 0.0183 | +0.0000 |

Other built numbers: {"_fingers_closing(native m, before the hand's scale)": {"l_wrap": {"half_finger_m": 0.029, "shaft_radius_m": 0.0196, "R_m": 0.0341, "joint_angles_deg": {"middle": [45.2, 59.2, 48.2], "index": [45.2, 59.2, 48.2], "ring": [45.2, 59.2, 48.2], "pinky": [45.2, 59.2, 48.2]}, "segments_from_shaft_line_m": {"middle": [0.0342, 0.0341, 0.0341], "index": [0.0325, 0.0256, 0.0179], "ring": [0.0271, 0.0197, 0.0328], "pinky": [0.0088, 0.0058, 0.0315]}, "segments_from_shaft_line_before_m": {"index": [0.0221, 0.0146, 0.0028], "middle": [0.0224, 0.0254, 0.011], "ring": [0.0138, 0.0197, 0.0226], "pinky": [0.0025, 0.0175, 0.0253]}, "segment_lengths_m": {"index": [0.0386, 0.0346, 0.041], "middle": [0.0528, 0.0416, 0.0409], "ring": [0.0454, 0.0403, 0.0414], "pinky": [0.0325, 0.0237, 0.0308]}, "thumb_share": [1.0, 0.0, 0.0]}, "l_before": {"tips_from_shaft_line_m": [0.0245, 0.0393, 0.0443, 0.0434], "aim_m": 0.0245, "curl_share": {}}, "l": {"tips_from_shaft_line_m": [0.0245, 0.0393, 0.0443, 0.0434], "tips_from_palm_m": [0.0893, 0.0505, 0.0549, 0.0792]}, "r_wrap": {"half_finger_m": 0.029, "shaft_radius_m": 0.0155, "R_m": 0.03, "joint_angles_deg": {"middle": [43.8, 69.8, 43.0], "index": [43.8, 69.8, 43.0], "ring": [43.8, 69.8, 43.0], "pinky": [43.8, 69.8, 43.0]}, "segments_from_shaft_line_m": {"middle": [0.0301, 0.0301, 0.03], "index": [0.038, 0.0328, 0.0108], "ring": [0.0147, 0.0127, 0.0402], "pinky": [0.0173, 0.0272, 0.0521]}, "segments_from_shaft_line_before_m": {"index": [0.0336, 0.0239, 0.0214], "middle": [0.0235, 0.0243, 0.0038], "ring": [0.0069, 0.0204, 0.0278], "pinky": [0.0173, 0.0266, 0.0402]}, "segment_lengths_m": {"index": [0.0386, 0.0346, 0.041], "middle": [0.0528, 0.0416, 0.0409], "ring": [0.0454, 0.0403, 0.0414], "pinky": [0.0325, 0.0237, 0.0308]}, "thumb_share": [1.0, 0.0, 0.0]}, "r_before": {"tips_from_shaft_line_m": [0.0108, 0.0345, 0.0529, 0.0636], "aim_m": 0.018, "curl_share": {}}, "r": {"tips_from_shaft_line_m": [0.0108, 0.0345, 0.0529, 0.0636], "tips_from_palm_m": [0.0888, 0.0464, 0.0527, 0.0788]}}, "_eyes_brought_forward": [{"ball_front_behind_lids_before_H": 0.0057, "brought_forward_H": 0.0023, "after_H": 0.0034, "centre_model(x his left, y up, z front)_m": [0.0794, 2.7984, 0.2973], "radius_m": 0.0378}, {"ball_front_behind_lids_before_H": 0.0057, "brought_forward_H": 0.0023, "after_H": 0.0034, "centre_model(x his left, y up, z front)_m": [-0.0794, 2.7984, 0.2973], "radius_m": 0.0378}], "_spear_shaft_made_longer_m": 0.0905, "_spear_lean_depth_deg(top toward the front)": 2.03, "_triangles": 43554}
