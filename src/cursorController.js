const { spawn } = require('child_process');

/**
 * Controlador ligero de cursor nativo en Windows mediante Win32 user32.dll.
 * Mantiene un proceso persistente de PowerShell con P/Invoke en memoria
 * para mover el puntero a 60Hz con latencia < 1ms y sin dependencias C++.
 */
class CursorController {
  constructor() {
    this.proc = null;
    this.ready = false;
    this.enabled = process.platform === 'win32';
    this.start();
  }

  start() {
    if (!this.enabled) return;

    const psScript = `
$code = @"
using System;
using System.Runtime.InteropServices;
public static class WinCursor {
    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);

    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();

    public static void Loop() {
        SetProcessDPIAware();
        Console.WriteLine("READY");
        Console.Out.Flush();
        string line;
        while ((line = Console.ReadLine()) != null) {
            if (line == "QUIT") break;
            if (line.Length > 2 && line[0] == 'M' && line[1] == ' ') {
                int sp = line.IndexOf(' ', 2);
                if (sp > 2) {
                    int x, y;
                    if (int.TryParse(line.Substring(2, sp - 2), out x) &&
                        int.TryParse(line.Substring(sp + 1), out y)) {
                        SetCursorPos(x, y);
                    }
                }
            }
        }
    }
}
"@
Add-Type -TypeDefinition $code -Language CSharp
[WinCursor]::Loop()
`;

    try {
      this.proc = spawn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
        {
          stdio: ['pipe', 'pipe', 'pipe'],
          windowsHide: true
        }
      );

      this.proc.stdout.on('data', (chunk) => {
        if (chunk.toString().includes('READY')) {
          this.ready = true;
        }
      });

      this.proc.on('exit', () => {
        this.ready = false;
        this.proc = null;
      });

      this.proc.on('error', () => {
        this.ready = false;
        this.proc = null;
      });
    } catch {
      this.ready = false;
    }
  }

  /**
   * Mueve el cursor real a coordenadas físicas de pantalla (x, y).
   */
  moveToPhysical(x, y) {
    if (!this.ready || !this.proc || !this.proc.stdin.writable) return false;
    try {
      this.proc.stdin.write(`M ${Math.round(x)} ${Math.round(y)}\n`);
      return true;
    } catch {
      return false;
    }
  }

  destroy() {
    if (this.proc) {
      try {
        if (this.proc.stdin.writable) {
          this.proc.stdin.write('QUIT\n');
        }
      } catch {
        // ignore
      }
      try {
        this.proc.kill();
      } catch {
        // ignore
      }
      this.proc = null;
      this.ready = false;
    }
  }
}

module.exports = CursorController;
