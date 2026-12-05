# Belok build script (Windows). Everything goes to C:\belok-build (ASCII path: the user folder has Cyrillic letters,
# which breaks Gradle/CMake). Downloads only from official sources: Google (Flutter, Android SDK),
# Adoptium (JDK), GitHub git-for-windows (MinGit), Microsoft via winget (VS Build Tools).
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
$Src = $PSScriptRoot
$Root = 'C:\belok-build'
$Log = Join-Path $Src 'build.log'
$Status = Join-Path $Src 'status.txt'
$Out = Join-Path $Src 'out'

function Log([string]$m) {
  $l = '[{0}] {1}' -f (Get-Date -Format 'HH:mm:ss'), $m
  Write-Host $l -ForegroundColor Cyan
  Add-Content -Path $Log -Value $l -Encoding UTF8
}
function Stat([string]$m) { Set-Content -Path $Status -Value $m -Encoding UTF8; Log "STATUS: $m" }
function Run([string]$exe, [string[]]$a) {
  Log ("> $exe " + ($a -join ' '))
  & $exe @a 2>&1 | ForEach-Object { $s = "$_"; Write-Host $s; Add-Content -Path $Log -Value $s -Encoding UTF8 }
  Log "exit $LASTEXITCODE"
  return $LASTEXITCODE
}
function Get-File([string]$url, [string]$dst) {
  if (Test-Path $dst) { return }
  Log "download $url"
  & curl.exe -L --fail --retry 3 -s -S -o "$dst.part" $url
  if ($LASTEXITCODE -ne 0) { throw "download failed: $url" }
  Move-Item "$dst.part" $dst
}

Set-Content -Path $Log -Value "Belok build $(Get-Date)" -Encoding UTF8
try {
  New-Item -ItemType Directory -Force $Root, "$Root\tmp", "$Root\pub-cache", "$Root\gradle", "$Root\android-home", $Out | Out-Null
  $env:TEMP = "$Root\tmp"; $env:TMP = "$Root\tmp"
  $env:PUB_CACHE = "$Root\pub-cache"
  $env:GRADLE_USER_HOME = "$Root\gradle"
  $env:ANDROID_USER_HOME = "$Root\android-home"
  $env:FLUTTER_SUPPRESS_ANALYTICS = 'true'
  # extracted SDK is owned by Administrators: tell git it is safe (this process only)
  $env:GIT_CONFIG_COUNT = '1'; $env:GIT_CONFIG_KEY_0 = 'safe.directory'; $env:GIT_CONFIG_VALUE_0 = '*'

  # --- C++ build tools for the EXE: start installing now, in parallel with the Android part ---
  $vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
  function Has-VC { (Test-Path $vswhere) -and [bool](& $vswhere -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath) }
  $vsProc = $null
  if (-not (Has-VC)) {
    Stat 'installing Visual Studio Build Tools (C++) in background'
    $vsProc = Start-Process winget -PassThru -ArgumentList @('install', '--id', 'Microsoft.VisualStudio.2022.BuildTools', '-e',
      '--accept-package-agreements', '--accept-source-agreements',
      '--override', '"--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"')
  }

  # --- git (Flutter needs it) ---
  if (-not (Get-Command git.exe -ErrorAction SilentlyContinue)) {
    if (-not (Test-Path "$Root\git\cmd\git.exe")) {
      Stat 'downloading MinGit'
      Get-File 'https://github.com/git-for-windows/git/releases/download/v2.47.1.windows.1/MinGit-2.47.1-64-bit.zip' "$Root\mingit.zip"
      New-Item -ItemType Directory -Force "$Root\git" | Out-Null
      & tar.exe -xf "$Root\mingit.zip" -C "$Root\git"
    }
    $env:Path = "$Root\git\cmd;" + $env:Path
  }

  # --- Flutter ---
  $flutter = (Get-Command flutter.bat -ErrorAction SilentlyContinue).Source
  if (-not $flutter -or $flutter -match '[^\x00-\x7F]' -or $flutter -match ' ') {
    $flutter = "$Root\flutter\bin\flutter.bat"
    if (-not (Test-Path $flutter)) {
      Stat 'downloading Flutter SDK (~1 GB)'
      $rel = Invoke-RestMethod 'https://storage.googleapis.com/flutter_infra_release/releases/releases_windows.json'
      $r = $rel.releases | Where-Object { $_.hash -eq $rel.current_release.stable } | Select-Object -First 1
      Log "Flutter $($r.version)"
      Get-File "$($rel.base_url)/$($r.archive)" "$Root\flutter.zip"
      Stat 'unpacking Flutter'
      & tar.exe -xf "$Root\flutter.zip" -C $Root
    }
  }
  $env:Path = (Split-Path $flutter) + ';' + $env:Path
  Log "flutter: $flutter"

  # --- JDK ---
  $jdk = 'C:\Program Files\Android\Android Studio\jbr'
  if (-not (Test-Path "$jdk\bin\java.exe")) {
    $jdk = Get-ChildItem "$Root\jdk" -Directory -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
    if (-not $jdk) {
      Stat 'downloading JDK 17'
      Get-File 'https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse' "$Root\jdk.zip"
      New-Item -ItemType Directory -Force "$Root\jdk" | Out-Null
      & tar.exe -xf "$Root\jdk.zip" -C "$Root\jdk"
      $jdk = Get-ChildItem "$Root\jdk" -Directory | Select-Object -First 1 -ExpandProperty FullName
    }
  }
  $env:JAVA_HOME = $jdk; $env:Path = "$jdk\bin;" + $env:Path
  Log "java: $jdk"

  # --- Android SDK (own copy in ASCII path) ---
  $sdk = "$Root\android-sdk"
  $sm = "$sdk\cmdline-tools\latest\bin\sdkmanager.bat"
  if (-not (Test-Path $sm)) {
    Stat 'downloading Android command-line tools'
    Get-File 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip' "$Root\cmdline.zip"
    New-Item -ItemType Directory -Force "$sdk\cmdline-tools" | Out-Null
    & tar.exe -xf "$Root\cmdline.zip" -C "$sdk\cmdline-tools"
    Rename-Item "$sdk\cmdline-tools\cmdline-tools" 'latest'
  }
  $env:ANDROID_HOME = $sdk; $env:ANDROID_SDK_ROOT = $sdk
  Stat 'Android SDK packages'
  if (-not (Test-Path "$sdk\platform-tools\adb.exe")) {
    # the user reads and accepts Google's Android SDK licenses here, in this window
    Stat 'WAITING: accept Android SDK licenses in the build window (type y + Enter)'
    Write-Host ''
    Write-Host '=== Android SDK: press y + Enter for each license to accept it ===' -ForegroundColor Yellow
    & $sm "--sdk_root=$sdk" --licenses
    & $sm "--sdk_root=$sdk" 'platform-tools' 'platforms;android-35' 'build-tools;35.0.0' 2>&1 |
      ForEach-Object { $s = "$_"; if ($s -notmatch '%') { Add-Content -Path $Log -Value $s -Encoding UTF8 } }
  }
  if (-not (Test-Path "$sdk\platform-tools\adb.exe")) { throw 'Android SDK install failed' }

  # --- product database: Open Food Facts CSV export (ODbL) + USDA SR Legacy (CC0) ---
  $dbDir = "$Root\db"
  New-Item -ItemType Directory -Force $dbDir | Out-Null
  $flag = Join-Path $Src 'builddb.txt'
  if ((Test-Path $flag) -or -not (Test-Path "$dbDir\products_light.db.gz")) {
    $py = Get-Command python.exe -ErrorAction SilentlyContinue | Where-Object { $_.Source -notmatch 'WindowsApps' } | Select-Object -First 1 -ExpandProperty Source
    if (-not $py) {
      $py = "$Root\python\python.exe"
      if (-not (Test-Path $py)) {
        Stat 'downloading Python (embeddable)'
        Get-File 'https://www.python.org/ftp/python/3.12.8/python-3.12.8-embed-amd64.zip' "$Root\python.zip"
        New-Item -ItemType Directory -Force "$Root\python" | Out-Null
        & tar.exe -xf "$Root\python.zip" -C "$Root\python"
      }
    }
    Log "python: $py"
    Stat 'downloading Open Food Facts CSV (~1 GB) and USDA'
    if (Test-Path $flag) { Remove-Item "$dbDir\off.csv.gz" -ErrorAction SilentlyContinue }  # fresh export on demand
    $usdaLocal = Join-Path $Src 'data\usda.zip'
    if (Test-Path $usdaLocal) { Copy-Item $usdaLocal "$dbDir\usda.zip" -Force }
    Get-File 'https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz' "$dbDir\off.csv.gz"
    Get-File 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip' "$dbDir\usda.zip"
    Stat 'building product database (10-30 min)'
    $env:PYTHONIOENCODING = 'utf-8'
    if ((Run $py @((Join-Path $Src 'tool\build_db.py'), "$dbDir\off.csv.gz", "$dbDir\products.db", '--gz', '--light', "$dbDir\products_light.db", '--usda', "$dbDir\usda.zip")) -ne 0) { throw 'database build failed' }
    Set-Content "$dbDir\db_date.txt" (Get-Date -Format 'yyyy-MM-dd') -Encoding ASCII
    Remove-Item $flag -ErrorAction SilentlyContinue
  }
  foreach ($f in 'products.db.gz', 'products_light.db.gz', 'db_date.txt') { Copy-Item "$dbDir\$f" $Out -Force }

  # --- source -> ASCII build dir (generated android/ windows/ build/ are kept between runs) ---
  $b = "$Root\src"
  foreach ($d in 'lib', 'test', 'tool') { & robocopy (Join-Path $Src $d) "$b\$d" /MIR /NFL /NDL /NJH /NJS /NP | Out-Null }
  foreach ($f in 'pubspec.yaml', 'analysis_options.yaml') { Copy-Item (Join-Path $Src $f) $b -Force }
  New-Item -ItemType Directory -Force "$b\assets" | Out-Null
  Copy-Item "$dbDir\products_light.db.gz" "$b\assets\products.db.gz" -Force
  Copy-Item "$dbDir\db_date.txt" "$b\assets\db_date.txt" -Force
  Set-Location $b
  $now = Get-Date; $bn = [int]($now.ToString('yyMMdd')) * 100 + [int][math]::Floor(($now.Hour * 60 + $now.Minute) / 15)  # grows every 15 min
  $lastFile = "$Root\last_build.txt"
  if (Test-Path $lastFile) { $last = [int](Get-Content $lastFile); if ($bn -le $last) { $bn = $last + 1 } }  # never reuse a number
  Set-Content $lastFile $bn -Encoding ASCII
  Set-Content (Join-Path $Out 'build.txt') $bn -Encoding ASCII
  $ver = @("--build-number=$bn", "--dart-define=BUILD=$bn")

  Stat 'flutter pub get'
  if ((Run $flutter @('pub', 'get')) -ne 0) { throw 'pub get failed' }
  if ((Run (Join-Path (Split-Path $flutter) 'dart.bat') @('run', 'tool/setup_platforms.dart')) -ne 0) { throw 'setup_platforms failed' }
  Stat 'flutter test (logic)'
  Run $flutter @('test', 'test/logic_test.dart') | Out-Null

  $apkOk = $false
  Stat 'building APK'
  if ((Run $flutter (@('build', 'apk', '--release', '--target-platform', 'android-arm64') + $ver)) -eq 0) {
    Copy-Item "$b\build\app\outputs\flutter-apk\app-release.apk" (Join-Path $Out 'Belok.apk') -Force
    $apkOk = $true
    Log 'APK OK'
    # same signing key for every update (Android refuses updates signed by another key)
    $ks = "$Root\android-home\debug.keystore"
    if (Test-Path $ks) { New-Item -ItemType Directory -Force (Join-Path $Src 'keystore') | Out-Null; Copy-Item $ks (Join-Path $Src 'keystore\debug.keystore') -Force }
  }

  if ($vsProc) {
    Stat 'waiting for Visual Studio Build Tools install'
    $vsProc.WaitForExit()
    Log "winget exit $($vsProc.ExitCode)"
  }
  $exeOk = $false
  if (Has-VC) {
    Stat 'building Windows EXE'
    if ((Run $flutter (@('build', 'windows', '--release') + $ver)) -eq 0) {
      $rd = "$b\build\windows\x64\runner\Release"
      $dst = Join-Path $Out 'Belok-windows'
      if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
      Copy-Item $rd $dst -Recurse
      $zip = Join-Path $Out 'Belok-windows.zip'
      if (Test-Path $zip) { Remove-Item $zip -Force }
      Push-Location $dst
      & tar.exe -a -c -f $zip @(Get-ChildItem -Name)
      Pop-Location
      $exeOk = $true
      Log 'EXE OK'
    }
  } else { Log 'no C++ build tools - EXE skipped' }

  Stat ("DONE apk=$apkOk exe=$exeOk")
} catch {
  Stat "FAILED: $($_.Exception.Message)"
}
