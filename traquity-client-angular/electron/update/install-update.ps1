# Replaces the app directory after TraQuity has exited. Arguments:
#   0 pid of the TraQuity process to wait for
#   1 app directory
#   2 new app directory
#   3 directory that holds the old app during the swap
#   4 staging directory
#   5 Java directory to move back after the swap, or empty
#   6 where to move it to
#   7 Java directory to delete after the swap, or empty
#   8 log file to append the outcome to
#   9 working directory for the launch
#  10 executable to launch, or empty
param(
  [int]$ProcessId,
  [string]$App,
  [string]$New,
  [string]$Previous,
  [string]$Staging,
  [string]$JavaFrom,
  [string]$JavaTo,
  [string]$JavaRemove,
  [string]$Log,
  [string]$Working,
  [string]$Launch
)

$ErrorActionPreference = 'Stop'

function Write-Log([string]$Message) {
  try {
    $timestamp = (Get-Date).ToString("yyyy-MM-dd'T'HH:mm:ss.fffzzz", [Globalization.CultureInfo]::InvariantCulture)
    [IO.File]::AppendAllText($Log, "$timestamp [update] $Message`n")
  } catch {
    # a failed log write must not abort the update
  }
}

function Get-Reason([Management.Automation.ErrorRecord]$Record) {
  $exception = $Record.Exception
  if ($exception.InnerException) {
    $exception.InnerException.Message
  } else {
    $exception.Message
  }
}

function Remove-Path([string]$Path) {
  Remove-Item -LiteralPath $Path -Recurse -Force -ErrorAction SilentlyContinue
}

function Move-Path([string]$From, [string]$To) {
  for ($i = 0; $i -lt 60; $i++) {
    try {
      [IO.Directory]::Move($From, $To)
      return $true
    } catch {
      $script:moveError = Get-Reason $_
      Start-Sleep -Milliseconds 500
    }
  }
  return $false
}

$running = Get-Process -Id $ProcessId -ErrorAction SilentlyContinue
if ($running -and -not $running.WaitForExit(60000)) {
  Write-Log "TraQuity did not exit within 60 s; the update was not installed"
  Remove-Path $Staging
  exit 1
}

Remove-Path $Previous
if (-not (Move-Path $App $Previous)) {
  Write-Log "$App could not be moved aside; the update was not installed: $moveError"
  Remove-Path $Staging
  exit 1
}
if (-not (Move-Path $New $App)) {
  $reason = $moveError
  if (Move-Path $Previous $App) {
    Write-Log "the new version could not be moved to ${App}; the previous version was restored: $reason"
  } else {
    Write-Log "the new version could not be moved to ${App}, nor the previous version back; it is in ${Previous}: $reason"
  }
  Remove-Path $Staging
  exit 1
}

if ($JavaFrom -and (Test-Path -LiteralPath $JavaFrom)) {
  try {
    [IO.Directory]::Move($JavaFrom, $JavaTo)
  } catch {
    Write-Log "the Java runtime could not be moved back to ${JavaTo}: $(Get-Reason $_)"
  }
}

if ($JavaRemove) {
  Remove-Path $JavaRemove
}

Remove-Path $Staging
Write-Log "the update was installed into $App"

if ($Launch) {
  if (Test-Path -LiteralPath $Working) {
    $directory = $Working
  } else {
    $directory = $App
  }
  try {
    Start-Process -FilePath $Launch -WorkingDirectory $directory
  } catch {
    Write-Log "the new version could not be started: $(Get-Reason $_)"
  }
}

Remove-Path $Previous
