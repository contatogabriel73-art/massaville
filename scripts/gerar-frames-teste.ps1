<#
  MASSAVILLE · cria clipes de TESTE (gradientes, sem texto) para a animação
  funcionar enquanto não há vídeos do Veo 3 em videos\.

  Rode:  powershell -ExecutionPolicy Bypass -File scripts\gerar-frames-teste.ps1

  Imita os clipes reais: 5 clipes de 8 s, 16:9, 24 fps, chamados v1-areia.mp4 ... v5-argamassa.mp4,
  e o último quadro de cada clipe é igual ao primeiro do seguinte.
  Os clipes ficam em videos-teste\ e passam pelo mesmo gerar-frames.ps1 dos vídeos reais.
#>
$ErrorActionPreference = 'Stop'
$root  = Split-Path -Parent $PSScriptRoot
$teste = Join-Path $root 'videos-teste'
New-Item -ItemType Directory -Force $teste | Out-Null
Get-ChildItem $teste -File | Remove-Item -Force

$nomes = 'v1-areia', 'v2-cal', 'v3-agua', 'v4-mistura', 'v5-argamassa'
# Cores de cada etapa: areia, cal, água, mistura, argamassa
$cores = @(
  @('0xd8b27d', '0x7a5532'),
  @('0xf4f0e6', '0xb9b2a4'),
  @('0x8fc0d4', '0x2f5566'),
  @('0xb7ab97', '0x5f564b'),
  @('0xa9a59e', '0x3d3a36')
)
$fps = 24; $porClipe = 8 * $fps   # 192 quadros por clipe

# 1) Um vídeo contínuo: 5 gradientes com transição suave entre eles
$in = @(); for ($i = 0; $i -lt 5; $i++) {
  $in += @('-f', 'lavfi', '-i', "gradients=s=1280x720:c0=$($cores[$i][0]):c1=$($cores[$i][1]):x0=0:y0=0:x1=1280:y1=720:speed=0.01:d=9.6:r=$fps")
}
$fc = "[0][1]xfade=transition=fade:duration=2:offset=7.6[a];[a][2]xfade=transition=fade:duration=2:offset=15.2[b];" +
      "[b][3]xfade=transition=fade:duration=2:offset=22.8[c];[c][4]xfade=transition=fade:duration=2:offset=30.4,format=yuv420p[out]"
$cont = Join-Path $teste '_continuo.mp4'
Write-Host "Criando vídeo de teste contínuo..."
& ffmpeg -hide_banner -v error -y @in -filter_complex $fc -map '[out]' -c:v libx264 -crf 16 -g 24 $cont
if ($LASTEXITCODE) { throw "Falha ao criar o vídeo de teste." }

# 2) Corta em 5 clipes de 192 quadros que se sobrepõem em 1 quadro
for ($i = 0; $i -lt 5; $i++) {
  $ini = $i * ($porClipe - 1); $fim = $ini + $porClipe
  $out = Join-Path $teste "$($nomes[$i]).mp4"
  & ffmpeg -hide_banner -v error -y -i $cont -vf "trim=start_frame=${ini}:end_frame=${fim},setpts=PTS-STARTPTS" -c:v libx264 -crf 16 -g 24 $out
  if ($LASTEXITCODE) { throw "Falha ao cortar o clipe $($nomes[$i])." }
}
Remove-Item $cont

& (Join-Path $PSScriptRoot 'gerar-frames.ps1') -PastaVideos $teste
