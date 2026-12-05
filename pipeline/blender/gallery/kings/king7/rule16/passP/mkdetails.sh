#!/bin/bash
# pass P: copies the last stills into the attach folder (git-ignored) and writes the details file with the sha256 of every attached file
cd /home/user/workspace/dte; A=out/work/king7_P/attach/final; L=out/work/king7_L; T=$1
cp $L/gallery.king7.front.$T.png $A/king7_P_front_film_2720x1530.png
cp $L/gallery.king7.close.$T.png $A/king7_P_close_film_2720x1530.png
cp $L/gallery.look.$T.png $A/king7_P_look_film_2720x1530.png
D=$A/king7_P_details.md; rm -f $D
{
echo "# KING 7, pass P: details (in work; rows stay stand-in)"
echo
echo "Written $(TZ=America/Boise date +%H:%M:%S) Mountain Time. Asset branch agent/king7-rule16-to-bar: the nine asset files 422754fb, then the tune alone 6a601aac (the head). Scripts: $(git ls-remote origin refs/heads/agent/king7-mpfb | cut -c1-8) on agent/king7-mpfb (one more scripts push follows this file)."
echo
echo "## sha256 of every attached file (the copies under out/work/king7_P/attach/final/)"
echo
for f in $(ls $A | grep -v king7_P_details.md); do echo "- $(sha256sum $A/$f | cut -d' ' -f1)  $f  ($(python3 -c "from PIL import Image;print('%dx%d'%Image.open('$A/$f').size)"))"; done
echo
echo "## sha256 of the stills in place (out/work/stills/)"
echo
for v in gallery.king7.front gallery.king7.close gallery.look; do echo "- $(sha256sum out/work/stills/$v.film.2720x1530.png | cut -d' ' -f1)  $v.film.2720x1530.png"; done
echo
echo "## sha256 of King 7's nine asset files"
echo
for f in public/assets/gallery/kings/king7/*; do echo "- $(sha256sum $f | cut -d' ' -f1)  $(basename $f)"; done
echo
cat out/work/king7_P/details_body.md
} > $D
echo DETAILS $(sha256sum $D | cut -c1-64)
