#!/bin/bash
# pass U: copies the stills, the clay head and the pair into the attach folder (git-ignored) and writes the details file with the sha256
# of every file. usage: mkdetailsT.sh <stills tag> <clay head tag> <clay tag for measS (views G, a and verts)>
cd /home/user/workspace/dte; A=out/work/king7_U/attach/final; L=out/work/king7_L; S=out/work/king7_S; TT=out/work/king7_U; T=$1; C=$2; mkdir -p $A; rm -f $A/*
cp $L/gallery.king7.front.$T.png $A/king7_U_front_film_2720x1530.png
cp $L/gallery.king7.close.$T.png $A/king7_U_close_film_2720x1530.png
cp $L/gallery.look.$T.png $A/king7_U_look_film_2720x1530.png
cp $TT/clay_head_${C}_TE_front_threequarter_profile.png $A/king7_U_clay_head_TE_front_threequarter_profile_2720x1530.png
cp $S/pair_TE_front_$T.png $A/king7_U_pair_TE_front_2720x1530.png
[ -n "$4" ] && cp $TT/clay_head_${4}_TE_front_threequarter_profile.png $A/king7_U_clay_only_not_in_films_head_${4}_TE_front_threequarter_profile_2720x1530.png
D=$A/king7_U_details.md
{
echo "# KING 7, pass U: details (in work; rows stay stand-in)"
echo
echo "Written $(TZ=America/Boise date +%H:%M:%S) Mountain Time. Asset branch agent/king7-rule16-to-bar: $(git log --oneline -3 | cut -c1-70 | tr '\n' ';'). Scripts: $(git ls-remote origin refs/heads/agent/king7-mpfb | cut -c1-8) on agent/king7-mpfb."
echo
echo "## sha256 of every attached file (the copies under out/work/king7_U/attach/final/)"
echo
for f in $(ls $A | grep -v king7_U_details.md); do echo "- $(sha256sum $A/$f | cut -d' ' -f1)  $f  ($(python3 -c "from PIL import Image;print('%dx%d'%Image.open('$A/$f').size)"))"; done
echo
echo "## sha256 of the stills in place"
echo
for v in gallery.king7.front gallery.king7.close gallery.look; do echo "- $(sha256sum $L/$v.$T.png | cut -d' ' -f1)  out/work/king7_L/$v.$T.png (the kept copy of out/work/stills/$v.film.2720x1530.png as it stood when taken)"; done
echo "- $(sha256sum $TT/clay_head_${C}_TE_front_threequarter_profile.png | cut -d' ' -f1)  out/work/king7_U/clay_head_${C}_TE_front_threequarter_profile.png"
echo "- $(sha256sum $S/pair_TE_front_$T.png | cut -d' ' -f1)  out/work/king7_S/pair_TE_front_$T.png"
echo
echo "## sha256 of King 7's nine asset files"
echo
for f in public/assets/gallery/kings/king7/*; do echo "- $(sha256sum $f | cut -d' ' -f1)  $(basename $f)"; done
echo
cat $TT/details_body.md
echo
echo "## All readings, as printed by out/work/king7_S/measS.sh $T $3"
echo
echo '```'
cat $TT/meas_$T.txt
echo '```'
echo
echo "## The block's underside against the plinth (out/work/king7_T/blockcheck.py)"
echo
echo '```'
cat $TT/block_$T.txt
echo '```'
} > $D
echo DETAILS $(sha256sum $D | cut -c1-64)
