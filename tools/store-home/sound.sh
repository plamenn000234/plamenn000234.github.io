#!/bin/sh
# Joins the frames of make.mjs with real kitchen sounds (Freesound, all CC0, ids in the file names) into the 30 s promo.
#   sh tools/store-home/sound.sh FRAMES_DIR SOUNDS_DIR OUT.mp4
set -e
F=$1; K=$2; O=$3; n=0; IN=""; G=""; M=""
# add FILE START LENGTH AT(seconds in the film) VOLUME(dB, after the slice is levelled to -3 dB peak) FADE_OUT
add() {
  p=$(ffmpeg -hide_banner -nostats -ss "$2" -t "$3" -i "$K"/*/"$1"_*.mp3 -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(.*\) dB/\1/p')
  v=$(awk "BEGIN{print -3-($p)+($5)}"); d=$(awk "BEGIN{print int($4*1000)}"); fo=$(awk "BEGIN{print $3-$6}")
  IN="$IN -ss $2 -t $3 -i $(ls "$K"/*/"$1"_*.mp3)"; n=$((n+1))
  G="$G[$n:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${v}dB,afade=t=in:d=0.008,afade=t=out:st=$fo:d=$6,adelay=$d:all=1[a$n];"; M="$M[a$n]"
}
add kitchen-day 0 28 0 -24 1.5
add plate-set-down 2.28 0.7 0.85 -5 0.3
add plate-set-down 4.03 0.7 1.25 -5 0.3
add plate-set-down 12.23 0.7 1.65 -5 0.3
for i in 0 1 2 3 4; do add ticket-clip-snap 0 0.4 "$(awk "BEGIN{print 2.05+$i*.13}")" -13 0.1; done
for t in 4 9.5 14 17.5; do add ticket-slide 0 1 $t -11 0.4; done
for t in 9 10.4 11 11.6 12.2; do add ticket-clip-snap 0 0.4 $t -9 0.1; done
add cut-carrot 14.05 1.8 14.3 -3 0.3
add butter-sizzle 0.5 2.1 15.6 -8 0.6
add fridge-latch 0.4 1.4 17.9 -13 0.4
add plate-set-down 20.73 0.8 19.4 -7 0.3
add plate-set-down 2.28 0.7 21.05 -7 0.3
add plate-set-down 4.03 0.7 21.35 -9 0.3
add steak-sizzling 0.5 4.8 21.5 -14 1
add desk-bell 0.75 1.9 26.55 -9 1.2
# shellcheck disable=SC2086
ffmpeg -v error -y -framerate 30 -i "$F/%05d.jpg" $IN -filter_complex "$G${M}amix=inputs=$n:normalize=0:duration=longest,apad,atrim=0:30,volume=11dB,alimiter=limit=0.8:level=0[a]" -map 0:v -map "[a]" -t 30 -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" -c:a aac -b:a 192k -movflags +faststart "$O"
