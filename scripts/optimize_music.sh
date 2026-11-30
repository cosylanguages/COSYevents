#!/usr/bin/env bash
# Re-encodes the club background tracks so the site does not ship 46 MB of audio.
#
# The originals were 166 kb/s stereo 48 kHz with a 360x360 cover image embedded in
# the ID3 tag, which autoplay pulled on every club page. The music plays quietly
# under speech, so mono at 96 kb/s is indistinguishable there while the file is
# ~43% smaller. The cover image is dropped: it costs bytes and nothing renders it.
#
#   scripts/optimize_music.sh [bitrate]   # default 96k
#
# Needs ffmpeg on PATH, or `pip install imageio-ffmpeg`. Deliberately not part of
# npm test: CI has no ffmpeg, and the result is committed binary data.
set -euo pipefail
cd "$(dirname "$0")/.."

BITRATE="${1:-96k}"
FFMPEG="${FFMPEG:-$(command -v ffmpeg || true)}"
if [ -z "$FFMPEG" ]; then
  FFMPEG="$(python3 -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')"
fi

for track in shared/audio/music/background*.mp3; do
  tmp="${track%.mp3}.tmp.mp3"
  "$FFMPEG" -nostdin -hide_banner -loglevel error -y -i "$track" -vn -ac 1 -ar 44100 \
    -codec:a libmp3lame -b:a "$BITRATE" -map_metadata 0 "$tmp"
  mv "$tmp" "$track"
  printf '%-45s %s bytes\n' "$track" "$(stat -c%s "$track")"
done
