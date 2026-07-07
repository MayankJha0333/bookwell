#!/usr/bin/env bash
# Stitch the recorded segments into one Fiverr-ready MP4 (H.264, faststart).
set -e
cd "$(dirname "$0")/../.."
mkdir -p demo
printf "file '%s'\nfile '%s'\nfile '%s'\n" \
  "$PWD/demo-raw/seg1.webm" "$PWD/demo-raw/seg2.webm" "$PWD/demo-raw/seg3.webm" > demo-raw/list.txt
ffmpeg -y -f concat -safe 0 -i demo-raw/list.txt \
  -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -r 25 \
  -movflags +faststart demo/bookwell-demo.mp4
ffprobe -v quiet -show_entries format=duration,size -of default=noprint_wrappers=1 demo/bookwell-demo.mp4
