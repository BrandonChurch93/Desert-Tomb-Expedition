# Installed gallery beams: same-camera film check

The overhead stone is now verified in pictures of the shared build. The earlier floor, pillars and light trials do not serve as this proof.

| Capture | Exact tree | Verified full-size PNG SHA-256 |
| --- | --- | --- |
| Original blue-edged beam | `e149f3fd` | `592710d0b492eaab53fe9ad9ba6e75bde02866e6df57f16dba8e6e5ceccb8401` |
| Installed carved beam | `70abc357` | `b726e76ca784849463db770b941dbe0d8e69d264d1ce241d169c50a04a441893` |
| Unmarked side-by-side overhead crop | Original left, installed right | `ea9accdd36e06a10054e84af85950e2dc9ef7a165df1c4f534b5d1ccc3a753e4` |

The capture report at `agent/gallery-weathering-r20`, commit `20f39f29` (`reports/gallery-floor/round44b-beam-check.md`), records clean builds and passing distribution checks of both exact trees, no overrides, the same six-fire gallery view, film tier, 16 samples, 2720 × 1530. Those build results are reported by the capture worker; they are not a new whole-project test result on the lead machine.

On the received originals, both halves of the 3600 × 560 comparison match the corresponding full frames at native scale: x = 460…2259, y = 0…559. The blue edging disappears; recessed panels and stepped edges replace the mottled flat strips. Beside the approved look, the panel undersides are still too red and too regular.

The beams are the only changed scene assets, not the only changed image pixels. Comparing decoded 8-bit RGB at the same coordinate, 354,743 pixels change by at least 8 in their largest channel. Of those, 346,574 (97.7%) are in the first 560 rows; 2,385 also change in the lower half of the frame. The cause of those lower differences was not isolated. The geometry result and the taste judgment stay separate: this verifies installation, not that the gallery is clear for film.
