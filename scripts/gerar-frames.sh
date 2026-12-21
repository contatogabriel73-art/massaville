#!/usr/bin/env bash
# MASSAVILLE · versão Mac/Linux do gerar-frames.ps1 (mesma saída; sem o ajuste automático de tamanho)
# Uso:  bash scripts/gerar-frames.sh [passo=2] [qualidade_desktop=60] [qualidade_celular=40] [recorte_x=0.65]
set -euo pipefail
PASSO="${1:-2}"; QD="${2:-60}"; QM="${3:-40}"; RX="${4:-0.65}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VID="$ROOT/videos"; OUT="$ROOT/frames"; DESK="$OUT/desktop"; MOB="$OUT/mobile"
command -v ffmpeg >/dev/null || { echo "ffmpeg não encontrado (brew install ffmpeg / apt install ffmpeg)"; exit 1; }

NOMES=(v1-areia v2-cal v3-agua v4-mistura v5-argamassa); CLIPS=()
for n in "${NOMES[@]}"; do
  f=$(find "$VID" -maxdepth 1 -type f \( -iname "$n.mp4" -o -iname "$n.mov" -o -iname "$n.webm" -o -iname "$n.mkv" \) | head -1)
  [ -n "$f" ] || { echo "Falta o clipe $n em $VID"; exit 1; }
  CLIPS+=("$f")
done
mkdir -p "$DESK" "$MOB"; rm -f "$DESK"/*.webp "$MOB"/*.webp
read W H < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=' ' "${CLIPS[0]}")
W=$((W/2*2)); H=$((H/2*2))

ARGS=(); CHAIN=""; LABELS=""; TOTAL=0; INICIOS=()
for i in "${!CLIPS[@]}"; do
  N=$(ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 "${CLIPS[$i]}")
  INICIOS+=("$TOTAL"); TRIM=""
  if [ "$i" -gt 0 ]; then TRIM="trim=start_frame=1,"; N=$((N-1)); fi   # tira o quadro repetido da emenda
  TOTAL=$((TOTAL+N))
  ARGS+=(-i "${CLIPS[$i]}")
  CHAIN+="[$i:v]${TRIM}setpts=PTS-STARTPTS,scale=$W:$H:force_original_aspect_ratio=increase,crop=$W:$H,setsar=1,format=yuv420p[v$i];"
  LABELS+="[v$i]"
done
CAT="${CHAIN}${LABELS}concat=n=${#CLIPS[@]}:v=1:a=0"
SEL="select='not(mod(n\,$PASSO))'"
ffmpeg -hide_banner -v error -stats -y "${ARGS[@]}" -filter_complex "$CAT,split=2[c1][c2];[c2]$SEL,scale=1280:-2:flags=lanczos[d]" \
  -map '[c1]' -an -c:v libx264 -crf 18 -preset fast "$OUT/animacao-completa.mp4" \
  -map '[d]' -fps_mode passthrough -c:v libwebp -quality "$QD" -compression_level 5 "$DESK/f_%04d.webp"
ffmpeg -hide_banner -v error -stats -y "${ARGS[@]}" -filter_complex "$CAT,$SEL,crop=w='trunc(ih*3/4/2)*2':h=ih:x='(iw-ih*3/4)*$RX':y=0,scale=720:-2:flags=lanczos[m]" \
  -map '[m]' -fps_mode passthrough -c:v libwebp -quality "$QM" -compression_level 5 "$MOB/f_%04d.webp"

ND=$(ls "$DESK"/*.webp | wc -l | tr -d ' '); NM=$(ls "$MOB"/*.webp | wc -l | tr -d ' ')
LIM=""; for s in "${INICIOS[@]}"; do LIM+="$(( (s + PASSO - 1) / PASSO )), "; done
cat > "$OUT/frames.js" <<EOF
/* Gerado por scripts/gerar-frames.sh. Nao edite a mao. */
window.MASSAVILLE_FRAMES = {
  fonte: "videos",
  ext: "webp",
  desktop: { dir: "frames/desktop/", foco: 0.6, passo: $PASSO, count: $ND, limites: [${LIM}$ND] },
  mobile:  { dir: "frames/mobile/",  foco: 0.5, passo: $PASSO, count: $NM, limites: [${LIM}$NM] }
};
EOF
echo "Pronto! Desktop: $ND frames ($(du -sh "$DESK" | cut -f1)) | Celular: $NM frames ($(du -sh "$MOB" | cut -f1))"
