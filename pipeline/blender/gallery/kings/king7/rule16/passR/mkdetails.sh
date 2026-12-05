#!/bin/bash
# pass R: copies the last stills and clays into the attach folder (git-ignored) and writes the details file with the sha256 of every attached file
# usage: mkdetails.sh <stills tag> <clay tag for the front> <clay tag for the head>
cd /home/user/workspace/dte; A=out/work/king7_R/attach/final; L=out/work/king7_L; T=$1
cp $L/gallery.king7.front.$T.png $A/king7_R_front_film_2720x1530.png
cp $L/gallery.king7.close.$T.png $A/king7_R_close_film_2720x1530.png
cp $L/gallery.look.$T.png $A/king7_R_look_film_2720x1530.png
cp out/work/king7_J/$2_A.png $A/king7_R_front_clay_2720x1530.png
cp out/work/king7_J/$3_G.png $A/king7_R_head_front_clay.png
cp out/work/king7_J/$3_q.png $A/king7_R_head_three_quarter_clay.png
D=$A/king7_R_details.md; rm -f $D
{
echo "# KING 7, pass R: details (in work; rows stay stand-in)"
echo
echo "Written $(TZ=America/Boise date +%H:%M:%S) Mountain Time. Asset branch agent/king7-rule16-to-bar: $(git log --oneline -3 | cut -c1-90 | tr '\n' ';'). Scripts: $(git ls-remote origin refs/heads/agent/king7-mpfb | cut -c1-8) on agent/king7-mpfb."
echo
echo "## sha256 of every attached file (the copies under out/work/king7_R/attach/final/)"
echo
for f in $(ls $A | grep -v king7_R_details.md); do echo "- $(sha256sum $A/$f | cut -d' ' -f1)  $f  ($(python3 -c "from PIL import Image;print('%dx%d'%Image.open('$A/$f').size)"))"; done
echo
echo "## sha256 of the stills in place"
echo
for v in gallery.king7.front gallery.king7.close gallery.look; do echo "- $(sha256sum $L/$v.$T.png | cut -d' ' -f1)  out/work/king7_L/$v.$T.png (the kept copy of out/work/stills/$v.film.2720x1530.png as it stood when taken)"; done
echo
echo "## sha256 of King 7's nine asset files"
echo
for f in public/assets/gallery/kings/king7/*; do echo "- $(sha256sum $f | cut -d' ' -f1)  $(basename $f)"; done
echo
cat out/work/king7_R/details_body.md
} > $D
echo DETAILS $(sha256sum $D | cut -c1-64)
