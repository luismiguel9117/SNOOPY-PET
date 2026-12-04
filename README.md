# Snoopy Desktop Pet 🐾

Mascota de escritorio interactiva de **Snoopy** para Windows (Electron), con animaciones auténticas estilo Peanuts, trajes intercambiables, casita roja, travesuras estilo Desktop Goose, modo bloqueo **"Cuidar la casa"** con contraseña y actualizaciones automáticas mediante GitHub Releases.

## Descargar e instalar (usuarios)

1. Descarga el último **`Snoopy-Desktop-Pet-Setup-x.x.x.exe`** desde la pestaña **[Releases](https://github.com/luismiguel9117/SNOOPY-PET/releases)**.
2. Ejecuta el instalador *(si Windows SmartScreen muestra un aviso porque no tiene certificado comercial, pulsa **Más información → Ejecutar de todas formas**)*.
3. Cuando salga una versión nueva, **Snoopy te avisará automáticamente** con una notificación y un cartelito en pantalla para descargar e instalar la actualización en un clic.

## Funciones principales

- **6 trajes reales** en el Panel Visual (`Ctrl + Shift + S` → **👕 Trajes**):
  - Clásico, Dinosaurio, Invierno (con animación *"¡Hace frío!"*), Policía, Joe Cool y Navidad (con animación de 12 cuadros poniéndose el traje de Santa y tocando la campana dorada).
- **Escenas y acciones**:
  - **Happy Dance** real sin fondo (72 cuadros animados con música y notas flotantes).
  - **Barón Rojo** y **siesta** sobre la casita roja arrastrable (junto a Woodstock).
  - **Dar comida** (plato rojo), **leer libro**, **escuchar música** y **globos de pensamiento** espontáneos estilo Peanuts.
- **Travesuras estilo Desktop Goose**: robar el cursor (`Esc` o agitar el mouse para soltarlo), notas de máquina de escribir y fotos Polaroid arrastrables.
- **🛡️ Cuidar la casa**: bloquea la pantalla con Snoopy Policía vigilando; haz clic en Snoopy para abrir el globito de contraseña.
- **🚀 Iniciar con Windows** y **🔄 Buscar actualizaciones** desde el Panel Visual (`⚙️ Ajustes`) o la bandeja del sistema.

---

## Desarrollo local

```bash
npm install
npm start
```

O haz doble clic en `iniciar-snoopy.bat`.

---

## Cómo compilar el instalador y publicar actualizaciones

El proyecto ya está conectado a `https://github.com/luismiguel9117/SNOOPY-PET`.

### Opción A: Compilar el `.exe` y subirlo manualmente a GitHub Releases (más simple)

1. Sube el número de versión en `package.json` (por ejemplo de `"1.0.0"` a `"1.0.1"`).
2. Compila el instalador:
   ```bash
   npm run dist
   ```
3. En la carpeta `dist/` se generarán estos 3 archivos clave:
   - `Snoopy-Desktop-Pet-Setup-1.0.1.exe`
   - `Snoopy-Desktop-Pet-Setup-1.0.1.exe.blockmap`
   - `latest.yml` *(obligatorio para que el auto-updater detecte la actualización)*
4. Ve a **GitHub → `luismiguel9117/SNOOPY-PET` → Releases → Draft a new release**:
   - **Tag:** `v1.0.1` (debe coincidir con la versión de `package.json`).
   - **Adjunta los 3 archivos** (`Setup.exe`, `.blockmap` y `latest.yml`).
   - Pulsa **Publish release**.

### Opción B: Publicar automáticamente desde la terminal (`npm run publish`)

1. Crea un Personal Access Token en GitHub con permiso `repo`.
2. En PowerShell:
   ```powershell
   $env:GH_TOKEN="tu_token_de_github"
   npm run publish
   ```
   `electron-builder` compilará el instalador y creará el Release en GitHub con `Setup.exe`, `.blockmap` y `latest.yml` automáticamente.
