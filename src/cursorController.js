const { spawn } = require('child_process');

/**
 * Controlador ligero nativo en Windows mediante Win32 user32.dll + UI Automation.
 * Mantiene un único proceso persistente de PowerShell con P/Invoke en memoria para:
 *  1) Mover el puntero a 60Hz con latencia < 1ms (travesuras de Snoopy).
 *  2) Detectar de forma 100% privada cuándo el usuario escribe dentro de un cuadro de texto
 *     (solo lee coordenadas del recuadro y actividad de entrada; NUNCA lee teclas ni campos de contraseña).
 */
class CursorController {
  constructor() {
    this.proc = null;
    this.ready = false;
    this.enabled = process.platform === 'win32';
    this.onTypingBox = null;
    this._stdoutBuf = '';
    this.start();
  }

  start() {
    if (!this.enabled) return;

    const psScript = `
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$code = @"
using System;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Automation;

public static class WinCursor {
    [StructLayout(LayoutKind.Sequential)]
    public struct POINT { public int X; public int Y; }

    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left, Top, Right, Bottom; }

    [StructLayout(LayoutKind.Sequential)]
    public struct GUITHREADINFO {
        public int cbSize;
        public int flags;
        public IntPtr hwndActive;
        public IntPtr hwndFocus;
        public IntPtr hwndCapture;
        public IntPtr hwndMenuOwner;
        public IntPtr hwndMoveSize;
        public IntPtr hwndCaret;
        public RECT rcCaret;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct LASTINPUTINFO {
        public uint cbSize;
        public uint dwTime;
    }

    [DllImport("user32.dll")]
    public static extern bool SetCursorPos(int X, int Y);

    [DllImport("user32.dll")]
    public static extern bool GetCursorPos(out POINT lpPoint);

    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();

    [DllImport("user32.dll")]
    public static extern bool GetGUIThreadInfo(uint idThread, ref GUITHREADINFO lpgui);

    [DllImport("user32.dll")]
    public static extern bool ClientToScreen(IntPtr hWnd, ref POINT lpPoint);

    [DllImport("user32.dll")]
    public static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);

    private static uint prevInputTime = 0;
    private static int prevMouseX = -99999;
    private static int prevMouseY = -99999;
    private static long lastNonMouseInputMs = 0;

    private static void SampleInputActivity() {
        try {
            POINT pt;
            GetCursorPos(out pt);
            LASTINPUTINFO lii = new LASTINPUTINFO();
            lii.cbSize = (uint)Marshal.SizeOf(typeof(LASTINPUTINFO));
            if (GetLastInputInfo(ref lii)) {
                bool mouseMoved = (Math.Abs(pt.X - prevMouseX) > 1 || Math.Abs(pt.Y - prevMouseY) > 1);
                if (prevInputTime != 0 && lii.dwTime != prevInputTime && !mouseMoved) {
                    lastNonMouseInputMs = Environment.TickCount;
                }
                prevInputTime = lii.dwTime;
            }
            prevMouseX = pt.X;
            prevMouseY = pt.Y;
        } catch {}
    }

    private static string QueryTypingBox() {
        SampleInputActivity();
        long age = unchecked(Environment.TickCount - (int)lastNonMouseInputMs);
        bool typingActive = lastNonMouseInputMs != 0 && age >= 0 && age < 2600;
        if (!typingActive) return "T 0 0 0 0 0";

        // 1) Intentar UI Automation (funciona en Chrome, Edge, WhatsApp, Discord, VS Code, Notepad, Word...)
        try {
            AutomationElement el = AutomationElement.FocusedElement;
            if (el != null) {
                if (el.Current.IsPassword) return "T 0 0 0 0 0";
                ControlType ct = el.Current.ControlType;
                bool isText = (ct == ControlType.Edit || ct == ControlType.Document || ct == ControlType.ComboBox);
                if (!isText) {
                    object vp;
                    if (el.TryGetCurrentPattern(ValuePattern.Pattern, out vp)) {
                        ValuePattern vpat = vp as ValuePattern;
                        if (vpat != null && !vpat.Current.IsReadOnly) isText = true;
                    }
                }
                if (isText) {
                    Rect r = el.Current.BoundingRectangle;
                    // Si hay caret Win32 más preciso dentro de un documento grande, preferirlo
                    GUITHREADINFO gti = new GUITHREADINFO();
                    gti.cbSize = Marshal.SizeOf(typeof(GUITHREADINFO));
                    if (GetGUIThreadInfo(0, ref gti) && gti.hwndCaret != IntPtr.Zero) {
                        POINT cp = new POINT { X = gti.rcCaret.Left, Y = gti.rcCaret.Bottom };
                        if (ClientToScreen(gti.hwndCaret, ref cp) && cp.X > 0 && cp.Y > 0) {
                            return "T 1 " + (cp.X - 60) + " " + (cp.Y - 28) + " " + (cp.X + 60) + " " + (cp.Y + 8);
                        }
                    }
                    if (!r.IsEmpty && !double.IsInfinity(r.Left) && !double.IsNaN(r.Left) && r.Width >= 20 && r.Height >= 10) {
                        return "T 1 " + (int)Math.Round(r.Left) + " " + (int)Math.Round(r.Top) + " " + (int)Math.Round(r.Right) + " " + (int)Math.Round(r.Bottom);
                    }
                }
            }
        } catch {}

        // 2) Respaldo Win32 GetGUIThreadInfo caret directo
        try {
            GUITHREADINFO gti = new GUITHREADINFO();
            gti.cbSize = Marshal.SizeOf(typeof(GUITHREADINFO));
            if (GetGUIThreadInfo(0, ref gti) && gti.hwndCaret != IntPtr.Zero) {
                POINT cp = new POINT { X = gti.rcCaret.Left, Y = gti.rcCaret.Bottom };
                if (ClientToScreen(gti.hwndCaret, ref cp) && cp.X > 0 && cp.Y > 0) {
                    return "T 1 " + (cp.X - 60) + " " + (cp.Y - 28) + " " + (cp.X + 60) + " " + (cp.Y + 8);
                }
            }
        } catch {}

        return "T 0 0 0 0 0";
    }

    public static void Loop() {
        SetProcessDPIAware();
        Console.WriteLine("READY");
        Console.Out.Flush();
        string line;
        while ((line = Console.ReadLine()) != null) {
            if (line == "QUIT") break;
            if (line == "Q") {
                Console.WriteLine(QueryTypingBox());
                Console.Out.Flush();
            } else if (line.Length > 2 && line[0] == 'M' && line[1] == ' ') {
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
Add-Type -TypeDefinition $code -Language CSharp -ReferencedAssemblies @("UIAutomationClient", "UIAutomationTypes", "WindowsBase")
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
        this._stdoutBuf += chunk.toString();
        const lines = this._stdoutBuf.split(/\r?\n/);
        this._stdoutBuf = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (line === 'READY') {
            this.ready = true;
          } else if (line.startsWith('T ') && typeof this.onTypingBox === 'function') {
            const parts = line.split(' ');
            if (parts.length >= 6) {
              const active = parts[1] === '1';
              const left = parseInt(parts[2], 10) || 0;
              const top = parseInt(parts[3], 10) || 0;
              const right = parseInt(parts[4], 10) || 0;
              const bottom = parseInt(parts[5], 10) || 0;
              this.onTypingBox({ active, left, top, right, bottom });
            }
          }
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

  /**
   * Consulta si el usuario está escribiendo en un recuadro de texto (no contraseña) y sus coordenadas físicas.
   */
  queryTypingBox() {
    if (!this.ready || !this.proc || !this.proc.stdin.writable) return false;
    try {
      this.proc.stdin.write('Q\n');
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
