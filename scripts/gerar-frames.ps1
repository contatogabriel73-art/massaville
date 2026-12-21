<#
  MASSAVILLE · gera os frames da animação do topo a partir dos 5 clipes do Veo 3

  1. Coloque na pasta  videos\  os 5 clipes (16:9), com estes nomes:
        v1-areia.mp4  v2-cal.mp4  v3-agua.mp4  v4-mistura.mp4  v5-argamassa.mp4
     (também aceita .mov, .webm e .mkv)
  2. Rode, dentro da pasta do site:
        powershell -ExecutionPolicy Bypass -File scripts\gerar-frames.ps1

  O que o script faz:
     - junta os clipes nessa ordem: se o último quadro de um bate com o primeiro do próximo,
       emenda direto (sem o quadro repetido); se não bate, funde um clipe no outro (dissolve);
     - pega 1 a cada 2 quadros (-Passo 2);
     - desktop: 1280 px de largura;
     - celular: 720 px de largura, recorte 3:4 no centro-direita (-RecorteX 0.65);
     - se os frames do celular passarem de -MaxMBCelular, baixa a qualidade (até 30) e,
       se ainda não couber, o celular passa a pegar 1 a cada 3 ou 4 quadros;
     - grava frames\frames.js com onde começa cada clipe (o site sincroniza o scroll com isso).

  Se a pasta videos\ estiver vazia, gera os frames de TESTE (scripts\gerar-frames-teste.ps1).

  Opções:
     -Passo 2               1 a cada N quadros (3 = mais leve)
     -QualidadeDesktop 60   qualidade WebP do desktop (0 a 100)
     -QualidadeCelular 55   qualidade WebP inicial do celular
     -MaxMBCelular 3.5      teto de tamanho dos frames do celular, em MB
     -RecorteX 0.65         posição do recorte do celular (0 = esquerda, 0.5 = centro, 1 = direita)
     -PastaVideos X         outra pasta de vídeos
     -Fusao auto            como juntar os clipes:
                              auto   = emenda contínua quando o último quadro bate com o primeiro do próximo;
                                       quando não bate, funde (dissolve) um clipe no outro
                              sempre = sempre funde      nunca = sempre emenda direto
     -FusaoSeg 1.0          duração da fusão, em segundos
#>
param(
  [int]$Passo = 2,
  [int]$QualidadeDesktop = 60,
  [int]$QualidadeCelular = 55,
  [double]$MaxMBCelular = 3.5,
  [double]$RecorteX = 0.65,
  [string]$PastaVideos = "",
  [ValidateSet('auto', 'sempre', 'nunca')][string]$Fusao = 'auto',
  [double]$FusaoSeg = 1.0
)
$ErrorActionPreference = 'Stop'
$inv  = [Globalization.CultureInfo]::InvariantCulture
$root = Split-Path -Parent $PSScriptRoot
$padrao = -not $PastaVideos
if ($padrao) { $PastaVideos = Join-Path $root 'videos' }

if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  throw "ffmpeg não encontrado. Instale com:  winget install Gyan.FFmpeg  (e abra um novo PowerShell)"
}

# ---------- 1. Encontra os 5 clipes, na ordem das etapas ----------
$ordem = 'v1-areia', 'v2-cal', 'v3-agua', 'v4-mistura', 'v5-argamassa'
$todos = @(Get-ChildItem -LiteralPath $PastaVideos -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -match '^\.(mp4|mov|webm|mkv)$' })
$clips = @(); $faltam = @()
foreach ($nome in $ordem) {
  $f = $todos | Where-Object { $_.BaseName -ieq $nome } | Select-Object -First 1
  if ($f) { $clips += $f } else { $faltam += $nome }
}

if ($clips.Count -eq 0 -and $padrao) {
  Write-Host "A pasta videos\ está vazia: gerando os frames de TESTE." -ForegroundColor Yellow
  & (Join-Path $PSScriptRoot 'gerar-frames-teste.ps1')
  return
}
if ($faltam.Count) { throw "Faltam clipes em ${PastaVideos}: $($faltam -join ', ')  (use exatamente estes nomes)" }

$frames = Join-Path $root 'frames'
$desk   = Join-Path $frames 'desktop'
$mob    = Join-Path $frames 'mobile'
New-Item -ItemType Directory -Force $desk, $mob | Out-Null

# ---------- 2. Informações dos clipes ----------
function Get-Info($path) {
  $o = & ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=width,height,r_frame_rate,nb_read_frames -of csv=p=0 $path
  $p = ($o | Select-Object -First 1).Trim().Split(',')
  $fr = $p[2].Split('/'); $fps = [double]$fr[0] / [double]$fr[1]
  [pscustomobject]@{ W = [int]$p[0]; H = [int]$p[1]; Fps = $fps; N = [int]$p[3] }
}
Write-Host "Clipes (nesta ordem):" -ForegroundColor Cyan
$info = @()
foreach ($c in $clips) {
  $i = Get-Info $c.FullName; $info += $i
  Write-Host ("  - {0,-20} {1}x{2}  {3:0.##} fps  {4} quadros" -f $c.Name, $i.W, $i.H, $i.Fps, $i.N)
}
$W = $info[0].W - ($info[0].W % 2); $H = $info[0].H - ($info[0].H % 2)

# ---------- 3. Confere as emendas (último quadro de um = primeiro do próximo?) ----------
Write-Host "`nConferindo as emendas (SSIM: 1,00 = quadros idênticos)..." -ForegroundColor Cyan
Push-Location $frames
$emendas = @()
for ($k = 1; $k -lt $clips.Count; $k++) {
  $last = $info[$k - 1].N - 1
  if (Test-Path ssim.txt) { Remove-Item ssim.txt }
  & ffmpeg -hide_banner -v error -i $clips[$k - 1].FullName -i $clips[$k].FullName -filter_complex "[0:v]select='eq(n\,$last)',scale=${W}:${H},setpts=0,format=yuv420p[a];[1:v]select='eq(n\,0)',scale=${W}:${H},setpts=0,format=yuv420p[b];[a][b]ssim=stats_file=ssim.txt" -frames:v 1 -f null - | Out-Null
  $s = 0.0
  if (Test-Path ssim.txt) { $m = [regex]::Match((Get-Content ssim.txt -Raw), 'All:([\d.]+)'); if ($m.Success) { $s = [double]::Parse($m.Groups[1].Value, $inv) } }
  $emendas += $s
  $ok = if ($s -ge 0.97) { 'continua (emenda direta)' } else { 'diferentes: entra fusão' }
  Write-Host ("  {0} -> {1}: {2:0.000}  {3}" -f $clips[$k - 1].BaseName, $clips[$k].BaseName, $s, $ok)
}
if (Test-Path ssim.txt) { Remove-Item ssim.txt }
Pop-Location

# ---------- 4. Monta o filtro: emenda contínua ou fusão (dissolve) entre os clipes ----------
$fps    = $info[0].Fps
$fpsTxt = $fps.ToString('0.######', $inv)
$Ff     = [Math]::Max(2, [int][Math]::Round($FusaoSeg * $fps))      # quadros de fusão
$durTxt = ($Ff / $fps).ToString('0.######', $inv)
$inputs = @(); $chain = ''
for ($i = 0; $i -lt $clips.Count; $i++) {
  $inputs += @('-i', $clips[$i].FullName)
  $chain  += "[${i}:v]setpts=PTS-STARTPTS,fps=$fpsTxt,scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,format=yuv420p,settb=AVTB[v$i];"
}
# $inicios = em que quadro cada fase "assume" (no meio da fusão, ou no 1º quadro novo da emenda direta)
$cur = '[v0]'; $L = $info[0].N; $inicios = @(0)
Write-Host "`nJunção dos clipes:" -ForegroundColor Cyan
for ($k = 1; $k -lt $clips.Count; $k++) {
  $fundir = ($Fusao -eq 'sempre') -or ($Fusao -eq 'auto' -and $emendas[$k - 1] -lt 0.97)
  if ($fundir) {
    $off = (($L - $Ff) / $fps).ToString('0.######', $inv)
    $chain += "${cur}[v$k]xfade=transition=fade:duration=${durTxt}:offset=$off,settb=AVTB[j$k];"
    $inicios += $L - [int][Math]::Floor($Ff / 2)
    $L += $info[$k].N - $Ff
    Write-Host ("  {0} -> {1}: fusão de {2} quadros ({3} s)" -f $clips[$k - 1].BaseName, $clips[$k].BaseName, $Ff, $durTxt)
  } else {
    $chain += "[v$k]trim=start_frame=1,setpts=PTS-STARTPTS[t$k];${cur}[t$k]concat=n=2:v=1:a=0,settb=AVTB[j$k];"
    $inicios += $L
    $L += $info[$k].N - 1
    Write-Host ("  {0} -> {1}: emenda direta (sem o quadro repetido)" -f $clips[$k - 1].BaseName, $clips[$k].BaseName)
  }
  $cur = "[j$k]"
}
$totalQ = $L
$cat = "$chain${cur}null"
function Get-Sel($p) { "select='not(mod(n\,$p))'" }
$rx  = $RecorteX.ToString($inv)
$cropCel = "crop=w='trunc(ih*3/4/2)*2':h=ih:x='(iw-ih*3/4)*$rx':y=0,scale=720:-2:flags=lanczos"

# Em qual frame começa cada clipe, pegando 1 a cada $p quadros
function Get-Limites($p) { @($inicios | ForEach-Object { [int][Math]::Ceiling($_ / $p) }) + [int][Math]::Ceiling($totalQ / $p) }
function Measure-MB($dir) { [Math]::Round(((Get-ChildItem $dir -Filter *.webp | Measure-Object Length -Sum).Sum) / 1MB, 2) }
function Count-Webp($dir) { @(Get-ChildItem $dir -Filter *.webp).Count }

# ---------- 5. Desktop (1280 px) + vídeo completo para conferência ----------
Get-ChildItem $desk, $mob -Filter *.webp -ErrorAction SilentlyContinue | Remove-Item -Force
$junto = Join-Path $frames 'animacao-completa.mp4'
Write-Host "`n[1/2] Frames desktop (1280 px, 1 a cada $Passo quadros)..." -ForegroundColor Cyan
& ffmpeg -hide_banner -v error -stats -y @inputs `
  -filter_complex "$cat,split=2[c1][c2];[c2]$(Get-Sel $Passo),scale=1280:-2:flags=lanczos[d]" `
  -map '[c1]' -an -c:v libx264 -crf 18 -preset fast $junto `
  -map '[d]' -fps_mode passthrough -c:v libwebp -quality $QualidadeDesktop -compression_level 5 (Join-Path $desk 'f_%04d.webp')
if ($LASTEXITCODE) { throw "Falha ao gerar os frames do desktop." }

# ---------- 6. Celular (720 px, centro-direita) dentro do teto de MB ----------
# Primeiro baixa a qualidade (até 30). Se não bastar, o celular passa a pegar 1 a cada 3 (ou 4) quadros.
$qMin = 30; $passoMax = [Math]::Max($Passo, 4)
$q = $QualidadeCelular; $passoCel = $Passo
while ($true) {
  Write-Host "`n[2/2] Frames celular (720 px, 1 a cada $passoCel quadros, qualidade $q)..." -ForegroundColor Cyan
  Get-ChildItem $mob -Filter *.webp -ErrorAction SilentlyContinue | Remove-Item -Force
  & ffmpeg -hide_banner -v error -stats -y @inputs -filter_complex "$cat,$(Get-Sel $passoCel),$cropCel[m]" `
    -map '[m]' -fps_mode passthrough -c:v libwebp -quality $q -compression_level 5 (Join-Path $mob 'f_%04d.webp')
  if ($LASTEXITCODE) { throw "Falha ao gerar os frames do celular." }
  $mbM = Measure-MB $mob
  if ($mbM -le $MaxMBCelular) { break }
  if ($q -gt $qMin) {
    $novo = [int][Math]::Floor($q * [Math]::Sqrt($MaxMBCelular / $mbM)) - 2
    $q = [Math]::Max($qMin, [Math]::Min($q - 5, $novo))
    Write-Host "  $mbM MB passa do teto de $MaxMBCelular MB: baixando a qualidade para $q" -ForegroundColor Yellow
  } elseif ($passoCel -lt $passoMax) {
    $passoCel++
    $q = [Math]::Max($qMin, [int][Math]::Floor($QualidadeCelular * 0.8))
    Write-Host "  $mbM MB ainda passa do teto: celular vai pegar 1 a cada $passoCel quadros" -ForegroundColor Yellow
  } else { break }
}

$nD = Count-Webp $desk; $nM = Count-Webp $mob
$limD = Get-Limites $Passo; $limM = Get-Limites $passoCel
if ($nD -ne $limD[-1]) { Write-Host "Aviso: desktop esperava $($limD[-1]) frames e saíram $nD." -ForegroundColor Yellow; $limD[-1] = $nD }
if ($nM -ne $limM[-1]) { Write-Host "Aviso: celular esperava $($limM[-1]) frames e saíram $nM." -ForegroundColor Yellow; $limM[-1] = $nM }

$fpsD  = ($info[0].Fps / $Passo).ToString('0.###', $inv)
$fonte = if ($padrao) { 'videos' } else { Split-Path -Leaf $PastaVideos }
$js = "/* Gerado por scripts/gerar-frames.ps1 em $(Get-Date -Format 'yyyy-MM-dd HH:mm'). Nao edite a mao. */`n" +
      "window.MASSAVILLE_FRAMES = {`n" +
      "  fonte: `"$fonte`",`n" +
      "  ext: `"webp`",`n" +
      "  desktop: { dir: `"frames/desktop/`", foco: 0.6, passo: $Passo, count: $nD, limites: [$($limD -join ', ')] },`n" +
      "  mobile:  { dir: `"frames/mobile/`",  foco: 0.5, passo: $passoCel, count: $nM, limites: [$($limM -join ', ')] }`n" +
      "};`n"
[IO.File]::WriteAllText((Join-Path $frames 'frames.js'), $js, (New-Object Text.UTF8Encoding $false))

$mbD = Measure-MB $desk; $mbM = Measure-MB $mob
Write-Host "`nPronto!" -ForegroundColor Green
Write-Host "  Desktop: $nD frames (1 a cada $Passo quadros, $fpsD por segundo de vídeo) = $mbD MB"
Write-Host "  Celular: $nM frames (1 a cada $passoCel quadros, qualidade $q) = $mbM MB"
Write-Host "  Início de cada clipe: desktop $($limD -join ', ')  |  celular $($limM -join ', ')"
if ($mbM -gt $MaxMBCelular) { Write-Host "  O celular passou de $MaxMBCelular MB mesmo no limite. Aumente -MaxMBCelular ou use -Passo 3." -ForegroundColor Yellow }
Write-Host "  Vídeo completo para conferir as emendas: frames\animacao-completa.mp4 (não sobe para o site)"
