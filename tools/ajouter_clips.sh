#!/usr/bin/env bash
# Convertit les clips déposés dans « HOKAI CLAUDE/clips » en WebM (VP8 + Vorbis, lisible par
# les deux navigateurs de Garry's Mod), les place dans loadingscreen/clips/ et régénère clips.js.
# Les clips déjà convertis ne sont pas refaits. Usage : bash tools/ajouter_clips.sh
set -euo pipefail

SRC="${1:-C:/Users/doria/Desktop/HOKAI CLAUDE/clips}"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$REPO/loadingscreen/clips"
mkdir -p "$OUT"
if ! command -v ffmpeg >/dev/null; then # installé par winget mais pas encore dans le PATH
  FF="$(ls -d "$LOCALAPPDATA"/Microsoft/WinGet/Packages/Gyan.FFmpeg*/ffmpeg-*/bin 2>/dev/null | head -1)"
  [ -n "$FF" ] && PATH="$PATH:$FF"
fi
command -v ffmpeg >/dev/null || { echo "ffmpeg introuvable"; exit 1; }

slug() { # nom de fichier propre : minuscules, sans accents ni espaces
  echo "$1" | iconv -f utf-8 -t ascii//TRANSLIT 2>/dev/null | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/_/g; s/^_+|_+$//g'
}

shopt -s nullglob nocaseglob
for f in "$SRC"/*.{mp4,mov,mkv,webm,avi,m4v}; do
  base="$(basename "$f")"; name="$(slug "${base%.*}")"; dst="$OUT/$name.webm"
  if [ -f "$dst" ]; then echo "déjà fait : $base"; continue; fi
  echo "conversion : $base -> clips/$name.webm"
  ffmpeg -hide_banner -loglevel error -y -i "$f" \
    -vf "scale='min(1280,iw)':-2:flags=lanczos,fps=30" \
    -c:v libvpx -b:v 1500k -crf 10 -qmin 4 -qmax 44 -deadline good -cpu-used 2 -auto-alt-ref 0 \
    -c:a libvorbis -b:a 112k -ac 2 -ar 44100 \
    "$dst"
  size=$(( $(stat -c %s "$dst") / 1024 ))
  echo "  -> ${size} Ko$( [ $size -gt 8192 ] && echo '  (lourd : pense à raccourcir ce clip)')"
done

# Régénère la liste
{
  echo "/*"
  echo " * Liste des clips du loading screen. Généré par tools/ajouter_clips.sh : ne pas modifier à la main."
  echo " * Liste vide = pas de clip, l'écran animé (personnages) s'affiche seul."
  echo " */"
  printf "var HOKAI_CLIPS = ["
  first=1
  for c in "$OUT"/*.webm; do
    [ $first -eq 1 ] && first=0 || printf ","
    printf '\n  "clips/%s"' "$(basename "$c")"
  done
  [ $first -eq 0 ] && printf "\n"
  echo "];"
} > "$REPO/loadingscreen/clips.js"
echo "clips.js : $(ls "$OUT"/*.webm 2>/dev/null | wc -l) clip(s)"
