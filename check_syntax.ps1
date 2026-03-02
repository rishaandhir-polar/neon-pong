$code = Get-Content "script.js" -Raw
$lines = $code -split "`r`n"
$stack = @()
$inBlockComment = $false

for ($i = 0; $i -lt $lines.Count; $i++) {
    $line = $lines[$i]
    $lineNum = $i + 1
    $chars = $line.ToCharArray()
    $inString = $false
    $stringChar = $null

    for ($j = 0; $j -lt $chars.Count; $j++) {
        $c = $chars[$j]

        # Handle Block Comments
        if ($inBlockComment) {
            if ($c -eq '*' -and $j + 1 -lt $chars.Count -and $chars[$j + 1] -eq '/') {
                $inBlockComment = $false
                $j++
            }
            continue
        }
        if ($c -eq '/' -and $j + 1 -lt $chars.Count -and $chars[$j + 1] -eq '*') {
            $inBlockComment = $true
            $j++
            continue
        }

        # Handle Line Comments
        if ($c -eq '/' -and $j + 1 -lt $chars.Count -and $chars[$j + 1] -eq '/') {
            break # Skip rest of line
        }

        # Handle Strings
        if ($inString) {
            if ($c -eq $stringChar) {
                if ($j -gt 0 -and $chars[$j - 1] -eq '\') {
                    # Escaped quote, continue
                } else {
                    $inString = $false
                }
            }
            continue
        }
        if ($c -eq '"' -or $c -eq "'") {
            $inString = $true
            $stringChar = $c
            continue
        }
        # Backtick strings (ignore multiline complexity for now, assume safe)
        if ($c -eq '`') {
             # naive skip
        }

        # Braces
        if ($c -eq '{') {
            $stack += @{ Char = '{'; Line = $lineNum }
        }
        elseif ($c -eq '}') {
            if ($stack.Count -eq 0) {
                Write-Host "ERROR: Unexpected '}' at Line $lineNum Column $j"
                exit
            }
            $last = $stack[$stack.Count - 1]
            if ($last.Char -ne '{') {
                Write-Host "ERROR: Mismatched '}' at Line $lineNum. Expected closing for $($last.Char) from Line $($last.Line)"
                exit
            }
            $stack = $stack[0..($stack.Count - 2)]
        }
    }
    if ($lineNum % 100 -eq 0) { Write-Host "Line $lineNum Stack Depth: $($stack.Count)" }
}

if ($stack.Count -gt 0) {
    $last = $stack[$stack.Count - 1]
    Write-Host "ERROR: Unclosed '{' at Line $($last.Line) (End of File)"
} else {
    Write-Host "SUCCESS: Braces Balanced"
}
