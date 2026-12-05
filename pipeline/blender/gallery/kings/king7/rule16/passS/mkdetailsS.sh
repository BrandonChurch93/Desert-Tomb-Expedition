#!/bin/bash
# pass S: copies the stills, clays and pairs into the attach folder (git-ignored) and writes the details file with the sha256 of every file
# usage: mkdetailsS.sh <stills tag> <clay tag>
cd /home/user/workspace/dte; A=out/work/king7_S/attach/final; L=out/work/king7_L; S=out/work/king7_S; T=$1; C=$2; mkdir -p $A; rm -f $A/*
cp $L/gallery.king7.front.$T.png $A/king7_S_front_film_2720x1530.png
cp $L/gallery.king7.close.$T.png $A/king7_S_close_film_2720x1530.png
cp $L/gallery.look.$T.png $A/king7_S_look_film_2720x1530.png
cp $S/clay_head_${C}_TE_front_threequarter.png $A/king7_S_clay_head_TE_front_threequarter_2720x1530.png
cp $S/clay_whole_TE_$C.png $A/king7_S_clay_arms_blades_TE_2720x1530.png
cp $S/pair_S09king_ours_look_$T.png $A/king7_S_pair_S09king_ours_look_2720x1530.png
cp $S/pair_TE_front_$T.png $A/king7_S_pair_TE_front_2720x1530.png
D=$A/king7_S_details.md
{
echo "# KING 7, pass S: details (in work; rows stay stand-in)"
echo
echo "Written $(TZ=America/Boise date +%H:%M:%S) Mountain Time. Asset branch agent/king7-rule16-to-bar: $(git log --oneline -4 | cut -c1-70 | tr '\n' ';'). Scripts: $(git ls-remote origin refs/heads/agent/king7-mpfb | cut -c1-8) on agent/king7-mpfb."
echo
echo "## sha256 of every attached file (the copies under out/work/king7_S/attach/final/)"
echo
for f in $(ls $A | grep -v king7_S_details.md); do echo "- $(sha256sum $A/$f | cut -d' ' -f1)  $f  ($(python3 -c "from PIL import Image;print('%dx%d'%Image.open('$A/$f').size)"))"; done
echo
echo "## sha256 of the stills in place"
echo
for v in gallery.king7.front gallery.king7.close gallery.look; do echo "- $(sha256sum $L/$v.$T.png | cut -d' ' -f1)  out/work/king7_L/$v.$T.png (the kept copy of out/work/stills/$v.film.2720x1530.png as it stood when taken)"; done
for f in clay_head_${C}_TE_front_threequarter.png clay_whole_TE_$C.png pair_S09king_ours_look_$T.png pair_TE_front_$T.png; do echo "- $(sha256sum $S/$f | cut -d' ' -f1)  out/work/king7_S/$f"; done
echo
echo "## sha256 of King 7's nine asset files"
echo
for f in public/assets/gallery/kings/king7/*; do echo "- $(sha256sum $f | cut -d' ' -f1)  $(basename $f)"; done
echo
cat $S/details_body.md
echo
echo "## All readings, as printed by out/work/king7_S/measS.sh $T $C"
echo
echo '```'
cat $S/meas_$T.txt
echo '```'
} > $D
echo DETAILS $(sha256sum $D | cut -c1-64)
