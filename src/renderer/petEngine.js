/**
 * Motor de comportamiento autónomo e interacción estilo Desktop Goose para Snoopy.
 * Maneja:
 *  - Animaciones vivas con física secundaria (resorte en orejas, squash & stretch, parpadeo, mirada)
 *  - Casita roja arrastrable (saltar al techo para dormir o jugar al Barón Rojo!)
 *  - Plato de comida rojo interactivo
 *  - Travesuras estilo Desktop Goose (robar cursor con escape seguro, arrastrar notas y polaroids, huellitas)
 *  - Niveles de frecuencia (Suave / Normal / Caótico) y sonidos suaves sintetizados
 */
class SnoopyPetEngine {
  constructor(canvas, notesLayer, contextMenuEl, toastEl) {
    this.canvas = canvas;
    this.renderer = new window.SnoopyRenderer(canvas);
    this.sound = new window.SnoopySoundEngine();
    this.notesLayer = notesLayer;
    this.contextMenuEl = contextMenuEl;
    this.toastEl = toastEl;

    this.screenW = window.innerWidth;
    this.screenH = window.innerHeight;
    this.taskbarY = window.innerHeight - 2;

    // Configuración del usuario
    this.paused = false;
    this.mischiefEnabled = true;
    this.mischiefLevel = 'normal'; // 'low' | 'normal' | 'chaos'
    this.soundEnabled = true;
    this.ignoreMouse = true;
    this.menuOpen = false;
    this.panelOpen = false;
    this.draggingPanel = null;
    this.petSizeName = 'normal';
    this.guardMode = false;
    this.guardBubbleOpen = false;
    this.guardAttempts = 0;
    this.petMouseDownPos = null;
    this.petDidDrag = false;
    this.pwdSetupOpen = false;
    this.pwdSetupLockAfter = false;
    this.draggingNote = null;
    this.draggingHouse = false;
    this.houseDragOffsetX = 0;

    // Panel visual de control ("Casita de Control")
    this.controlPanelEl = document.getElementById('control-panel');
    this.panelHeaderEl = document.getElementById('panel-header');
    this.panelCloseBtnEl = document.getElementById('panel-close-btn');

    // Menú radial de círculos alrededor de la casita roja
    this.radialMenuEl = document.getElementById('house-radial-menu');
    this.radialOpen = false;
    this.radialActiveGroup = null;
    this.radialCloseAt = 0;
    this.radialPrimaryEls = [];
    this.radialSubEls = [];
    this.radialGroups = [
      {
        id: 'outfits',
        icon: '👕',
        label: 'Trajes',
        items: [
          { img: '../assets/rig/classic_thumb.png', label: 'Clásico', cmd: 'outfit_classic' },
          { img: '../assets/rig/snoopy_dino.png', label: 'Dino', cmd: 'outfit_dino' },
          { img: '../assets/rig/cold_5_puffer.png', label: 'Invierno', cmd: 'outfit_puffer' },
          { img: '../assets/rig/police_1_patrol.png', label: 'Policía', cmd: 'outfit_police' },
          { img: '../assets/rig/joe_cool.png', label: 'Joe Cool', cmd: 'outfit_joecool' },
          { img: '../assets/rig/christmas/xmas_10.png', label: 'Navidad', cmd: 'outfit_santa' }
        ]
      },
      {
        id: 'scenes',
        icon: '🎬',
        label: 'Escenas',
        items: [
          { icon: '👀', label: 'Pantalla', cmd: 'screen_peek' },
          { icon: '🎵', label: 'Baile', cmd: 'happy_dance' },
          { icon: '🎅', label: 'Show Xmas', cmd: 'christmas' },
          { icon: '✈️', label: 'Barón', cmd: 'aviator' },
          { icon: '🍖', label: 'Comida', cmd: 'feed_snoopy' },
          { icon: '💤', label: 'Dormir', cmd: 'sleep_doghouse' }
        ]
      },
      {
        id: 'notes',
        icon: '📝',
        label: 'Notas',
        primaryClass: 'primary-note',
        directCmd: 'open_custom_note',
        items: [
          { icon: '✏️', label: 'Mi nota', cmd: 'open_custom_note' },
          { icon: '📜', label: 'Snoopy', cmd: 'bring_note' },
          { icon: '📷', label: 'Polaroid', cmd: 'bring_polaroid' },
          { icon: '🧹', label: 'Limpiar', cmd: 'clear_notes' }
        ]
      },
      {
        id: 'fun',
        icon: '🐾',
        label: 'Juegos',
        items: [
          { icon: '🔍', label: 'Lupa', cmd: 'loupe_inspect' },
          { icon: '🖱️', label: 'Robar', cmd: 'steal_cursor' },
          { icon: '💭', label: 'Frase', cmd: 'say_thought' },
          { icon: '🐤', label: 'Woodstock', cmd: 'summon_woodstock' },
          { icon: '📖', label: 'Leer', cmd: 'read_book' }
        ]
      },
      {
        id: 'house',
        icon: '⚙️',
        label: 'Casa',
        items: [
          { icon: '🛡️', label: 'Bloquear', cmd: 'guard_house' },
          { icon: '✨', label: 'Panel', cmd: 'open_panel' },
          { icon: '🔊', label: 'Sonido', cmd: 'toggle_sound' },
          { icon: '⏸', label: 'Pausar', cmd: 'toggle_pause' }
        ]
      }
    ];

    // Creador / editor de notas flotantes personalizadas
    this.customNoteOverlayEl = document.getElementById('custom-note-overlay');
    this.customNoteCardEl = document.getElementById('custom-note-card');
    this.customNoteHeadingEl = document.getElementById('custom-note-heading');
    this.customNoteTitleInputEl = document.getElementById('custom-note-title-input');
    this.customNoteTextInputEl = document.getElementById('custom-note-text-input');
    this.customNoteColorSwatchesEl = document.getElementById('note-color-swatches');
    this.customNoteDeliverWrapEl = document.getElementById('custom-note-deliver-wrap');
    this.customNoteDeliverChkEl = document.getElementById('custom-note-deliver-chk');
    this.customNoteCloseBtnEl = document.getElementById('custom-note-close-btn');
    this.customNoteCancelBtnEl = document.getElementById('custom-note-cancel-btn');
    this.customNoteSaveBtnEl = document.getElementById('custom-note-save-btn');
    this.customNoteOpen = false;
    this.customNoteColor = 'yellow';
    this.editingNoteObj = null;

    // Detector de escritura en cuadros de texto (para sacar la lupa y observar!)
    this.typingWatcher = {
      active: false,
      rect: null,
      lastSeenAt: 0,
      cooldownUntil: 0
    };

    // Tarjeta flotante de actualización + info de app
    this.updateBannerEl = document.getElementById('update-banner');
    this.updateHeadingEl = document.getElementById('update-banner-heading');
    this.updateMsgEl = document.getElementById('update-banner-msg');
    this.updateProgressWrapEl = document.getElementById('update-progress-wrap');
    this.updateProgressBarEl = document.getElementById('update-progress-bar');
    this.updatePrimaryBtnEl = document.getElementById('update-primary-btn');
    this.updateLaterBtnEl = document.getElementById('update-later-btn');
    this.updateCloseBtnEl = document.getElementById('update-close-btn');
    this.versionLabelEl = document.getElementById('app-version-label');
    this.checkUpdateBtnEl = document.getElementById('btn-check-update');
    this.updateBannerOpen = false;
    this.updateInfo = { status: 'idle', version: null, canDirectDownload: true, releaseUrl: null };
    this.autoLaunchEnabled = false;
    this.appVersion = '1.0.0';
    this.isPackagedApp = false;

    // Elementos del modo "Cuidar la casa" (globito minimalista sobre Snoopy)
    this.guardBackdropEl = document.getElementById('guard-backdrop');
    this.guardBubbleEl = document.getElementById('guard-bubble');
    this.guardBubbleMsgEl = document.getElementById('guard-bubble-msg');
    this.guardInputEl = document.getElementById('guard-password-input');
    this.pwdSetupOverlayEl = document.getElementById('pwd-setup-overlay');
    this.pwdSetupCardEl = document.getElementById('pwd-setup-card');
    this.pwdSetupTitleEl = document.getElementById('pwd-setup-title');
    this.pwdSaveBtnEl = document.getElementById('pwd-save-btn');
    this.pwdCancelBtnEl = document.getElementById('pwd-cancel-btn');
    this.pwdNewInputEl = document.getElementById('pwd-new-input');
    this.pwdConfirmInputEl = document.getElementById('pwd-confirm-input');
    this.pwdSetupErrorEl = document.getElementById('pwd-setup-error');

    // Cursor global (60Hz desde main.js)
    this.cursor = { x: this.screenW * 0.5, y: this.screenH * 0.5, vx: 0, vy: 0 };
    this.lastCursor = { x: this.cursor.x, y: this.cursor.y };
    this.petStrokeAccum = 0;
    this.petCooldown = 0;

    // Casita roja clásica (esquina derecha sobre la barra de tareas)
    this.doghouse = {
      visible: true,
      x: Math.max(140, this.screenW - 150),
      y: this.taskbarY,
      scale: 1.0,
      rumble: false
    };

    // Plato de comida rojo
    this.foodBowl = {
      visible: false,
      x: this.screenW * 0.5 + 120,
      y: this.taskbarY,
      scale: 1.0,
      amount: 1.0
    };

    // Entidad Snoopy
    this.pet = {
      x: this.screenW * 0.5,
      y: this.taskbarY,
      groundY: this.taskbarY,
      vx: 0,
      vy: 0,
      speed: 0,
      facing: 1,
      scale: 1.05,
      style: 'illustrated', // 'illustrated' | 'vector'
      outfit: 'classic', // 'classic' | 'puffer'
      state: 'walk',
      stateTimer: 3.5,
      targetX: this.screenW * 0.65,
      targetY: this.taskbarY,
      walkPhase: 0,

      // Física secundaria
      earAngle: 0.08,
      earVel: 0,
      squashX: 1,
      squashY: 1,
      squashVelX: 0,
      squashVelY: 0,

      // Parpadeo y mirada
      blinkTimer: 2.5,
      isBlinking: false,
      lookX: 0,
      lookY: 0,

      // Robo de cursor
      grabStruggle: 0,
      lastSetCursorX: null,
      lastSetCursorY: null,

      // Arrastre de nota / polaroid
      noteStage: null,
      activeNoteEl: null,
      noteSide: -1,

      // Salto parabólico (hacia / desde el techo de la casita)
      onRoof: false,
      roofIntent: null, // 'sleep' | 'aviator'
      jump: null,

      // Secuencia "¡Hace frío!" + Navidad + globito de diálogo/pensamiento + estado Policía
      coldElapsed: 0,
      coldStepTriggered: 0,
      christmasElapsed: 0,
      christmasFrame: 1,
      christmasStepIdx: -1,
      speechText: '',
      speechTimer: 0,
      speechMaxTimer: 3.5,
      speechStyle: 'speech', // 'speech' | 'thought'
      isPoliceGuard: false,
      policePose: 'patrol', // 'patrol' | 'baton' | 'halt' | 'whistle' | 'salute' | 'angry'
      policePoseTimer: 0
    };

    // Woodstock
    this.woodstock = {
      active: false,
      x: -40,
      y: this.taskbarY - 100,
      vx: 0,
      vy: 0,
      facing: 1,
      scale: 1.05,
      perched: false,
      sleeping: false,
      timer: 0,
      leaving: false
    };

    this.particles = [];
    this.pawPrints = [];
    this.pawCooldown = 0;
    this.particleCooldown = 0;
    this.eatSoundCooldown = 0;
    this.mischiefCooldown = 14;
    this.woodstockCooldown = 18;
    this.thoughtCooldown = 11; // Primer globo de pensamiento espontáneo tras ~11s

    this.thoughtPhrases = {
      general: [
        'YO PUEDO,\nYO LO LOGRO',
        'HOY VA A SER\nUN GRAN DÍA',
        'NO TE RINDAS,\nVAS MUY BIEN',
        'UN PASO A LA VEZ\nY LLEGARÁS LEJOS',
        'RESPIRA HONDO,\nTODO SALDRÁ BIEN',
        '¿YA ES HORA\nDE LA CENA?',
        'TOMA UN POCO\nDE AGUA 💧',
        'ESTIRA LA ESPALDA\nUN SEGUNDO',
        'ME MEREZCO\nUNA GALLETA 🍪',
        'SI SNOOPY PUEDE,\nTÚ TAMBIÉN',
        'UN DESCANSO\nTAMBIÉN AYUDA',
        '¿Y SI HACEMOS\nUN HAPPY DANCE?',
        'ERES INCREÍBLE,\nNO LO OLVIDES',
        'CON CALMA,\nTODO SE RESUELVE',
        'EXTRAÑO A\nWOODSTOCK...'
      ],
      dino: [
        'SOY UN DINO\nMUY FEROZ 🦖',
        'RAWR... PERO\nCON CARIÑO',
        'EL T-REX MÁS\nLINDO DE TODOS'
      ],
      puffer: [
        'QUÉ CALENTITA\nESTA CHAQUETA',
        'CON ESTE GORRITO\nNADA ME DETIENE',
        'LISTO PARA\nEL INVIERNO ❄'
      ],
      police: [
        'TODO EN ORDEN\nEN ESTE ESCRITORIO',
        'OFICIAL SNOOPY\nSIEMPRE ALERTA',
        'NADIE ROBA CLICS\nEN MI TURNO'
      ],
      joecool: [
        'DEMASIADO COOL\nPARA ESTRESARSE',
        'ESTILO 100%,\nPREOCUPACIONES 0%',
        'JOE COOL APRUEBA\nTU TRABAJO 🕶️'
      ],
      santa: [
        '¡JO, JO, JO!\n¡FELIZ NAVIDAD! 🔔',
        '¿TE PORTASTE BIEN\nESTE AÑO? 🎅',
        'NECESITO LECHE\nY GALLETAS 🍪'
      ]
    };

    this.isDraggingPet = false;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.falling = false;

    this.notes = [];
    this.noteMessages = [
      {
        title: 'MAQUINA_DE_ESCRIBIR.TXT',
        body: 'Era una noche oscura y tormentosa...\nDe repente, un beagle muy guapo decidió tomar prestado tu cursor.'
      },
      {
        title: 'AVISO_IMPORTANTE.TXT',
        body: 'Estimado humano:\nMi plato de comida lleva vacío aproximadamente 4 minutos.\nActúa en consecuencia.'
      },
      {
        title: 'NOTA_DE_WOODSTOCK.TXT',
        body: '||| || |||| || |||!\n|| ||||| ||||!\n(Traducción: Snoopy dice que te tomes un descanso.)'
      },
      {
        title: 'DIARIO_DEL_AS.TXT',
        body: 'Bitácora del As de la Aviación:\nEl Barón Rojo atacó de nuevo, pero lo esquivé haciendo un Happy Dance.'
      },
      {
        title: 'CONSEJO_SNOOPY.TXT',
        body: 'Regla #1 de la vida:\nSi algo no sale a la primera, súbete al techo de tu casita y duerme una siesta.'
      },
      {
        title: 'TRAVESURA.TXT',
        body: 'Oye...\n¿Me dejas perseguir tu ratón otro ratito?\nPrometo devolverlo. (Casi siempre.)'
      }
    ];

    this.polaroids = [
      {
        caption: '¡Maldición, Barón Rojo!',
        imgSrc: '../assets/polaroid_baron_rojo.jpg'
      },
      {
        caption: 'SE BUSCA: Cena urgente',
        bg: '#fef3c7',
        svg: `
          <svg viewBox="0 0 180 115" width="180" height="115" xmlns="http://www.w3.org/2000/svg">
            <rect width="180" height="115" fill="#fef3c7"/>
            <text x="90" y="26" text-anchor="middle" font-family="Courier New, monospace" font-weight="900" font-size="14" fill="#b91c1c">SUPPER TIME!</text>
            <path d="M46 92 L58 60 L122 60 L134 92 Z" fill="#e11d48" stroke="#1e1b18" stroke-width="2.8"/>
            <ellipse cx="90" cy="60" rx="32" ry="7" fill="#fda4af" stroke="#1e1b18" stroke-width="2.5"/>
            <rect x="76" y="72" width="28" height="9" rx="4.5" fill="#ffffff"/>
            <text x="90" y="48" text-anchor="middle" font-family="Segoe UI, sans-serif" font-weight="800" font-size="11" fill="#78350f">(estoy vacío 😢)</text>
          </svg>
        `
      },
      {
        caption: 'Expediente: El Ladrón de Mouse',
        bg: '#e2e8f0',
        svg: `
          <svg viewBox="0 0 180 115" width="180" height="115" xmlns="http://www.w3.org/2000/svg">
            <rect width="180" height="115" fill="#f1f5f9"/>
            <line x1="0" y1="28" x2="180" y2="28" stroke="#cbd5e1" stroke-width="1.5"/>
            <line x1="0" y1="56" x2="180" y2="56" stroke="#cbd5e1" stroke-width="1.5"/>
            <line x1="0" y1="84" x2="180" y2="84" stroke="#cbd5e1" stroke-width="1.5"/>
            <path d="M52 26 L52 80 L67 66 L77 88 L87 84 L77 62 L96 62 Z" fill="#ffffff" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>
            <text x="132" y="54" text-anchor="middle" font-family="Courier New, monospace" font-weight="900" font-size="13" fill="#dc2626">¡MÍO!</text>
            <text x="132" y="74" text-anchor="middle" font-size="22">🐾</text>
          </svg>
        `
      },
      {
        caption: 'Snoopy & Woodstock ♥',
        imgSrc: '../assets/polaroid_snoopy_woodstock.jpg'
      }
    ];

    this._bindEvents();
    this._setupIPC();
    this._restoreCustomNotes();
    this._lastFrame = performance.now();
    requestAnimationFrame((now) => this._loop(now));
  }

  _getRoofTopY() {
    return this.doghouse.y - 118 * this.doghouse.scale;
  }

  _getNextMischiefDelay() {
    if (this.mischiefLevel === 'chaos') return 10 + Math.random() * 8;
    if (this.mischiefLevel === 'low') return 55 + Math.random() * 28;
    return 24 + Math.random() * 18;
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this.screenW = window.innerWidth;
      this.screenH = window.innerHeight;
      this.renderer.resize(this.screenW, this.screenH);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.pwdSetupOpen) return;

      if (e.button === 2) {
        if (this.guardMode) {
          this.pet.policePose = 'angry';
          this.pet.policePoseTimer = 1.6;
          this.pet.speechText = '👮 ¡Primero la contraseña!';
          this.pet.speechTimer = 2.0;
          this.sound.playWhistle();
          return;
        }
        if (this._isPointOnPet(e.clientX, e.clientY) || this._isPointOnDoghouse(e.clientX, e.clientY)) {
          e.preventDefault();
          this._openContextMenu(e.clientX, e.clientY);
        }
        return;
      }

      if (this.menuOpen) {
        this._closeContextMenu();
      }

      if (e.button === 0 && this._isPointOnPet(e.clientX, e.clientY)) {
        this.petMouseDownPos = { x: e.clientX, y: e.clientY };
        this.petDidDrag = false;
        this.isDraggingPet = true;
        this.falling = false;
        this.pet.onRoof = false;
        this.pet.jump = null;
        this.doghouse.rumble = false;
        this.dragOffsetX = this.pet.x - e.clientX;
        this.dragOffsetY = this.pet.y - e.clientY;
        this._cancelSpecialState();
        this.pet.vx = 0;
        this.pet.vy = 0;
        if (!this.guardMode) {
          this.pet.state = 'dragged';
          this._triggerSquash(0.86, 1.18);
          this.sound.playBark();
        }
      } else if (e.button === 0 && this._isPointOnDoghouse(e.clientX, e.clientY)) {
        this.draggingHouse = true;
        this._closeHouseRadial();
        this.houseDragOffsetX = this.doghouse.x - e.clientX;
      } else if (this.guardMode && e.button === 0) {
        if (this.guardBubbleOpen) {
          this._closeGuardBubble();
        } else {
          this.pet.policePose = 'whistle';
          this.pet.policePoseTimer = 1.1;
          this.pet.speechText = '¡Fiuuu! Hazme clic y dime la clave 👮';
          this.pet.speechTimer = 2.2;
          this.sound.playWhistle();
        }
      }
    });

    this.canvas.addEventListener('dblclick', (e) => {
      if (this.pwdSetupOpen) return;
      if (this._isPointOnPet(e.clientX, e.clientY)) {
        this.triggerAction('happy_dance');
        this._spawnHearts(6);
        if (this.guardMode) {
          this.pet.speechText = '¡Jeje, pero sigo vigilando! 🛡️';
          this.pet.speechTimer = 2.4;
        }
      } else if (this._isPointOnDoghouse(e.clientX, e.clientY)) {
        this.triggerAction('aviator');
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isDraggingPet) {
        if (this.petMouseDownPos) {
          const moved = Math.hypot(e.clientX - this.petMouseDownPos.x, e.clientY - this.petMouseDownPos.y);
          if (moved > 7 && !this.petDidDrag) {
            this.petDidDrag = true;
            this.pet.state = 'dragged';
            this._triggerSquash(0.86, 1.18);
            this.sound.playBark();
            if (this.guardMode) {
              this._closeGuardBubble();
              this.pet.speechText = '¡Oye, estoy vigilando! 🐾';
              this.pet.speechTimer = 1.8;
            }
          }
        }
        if (this.petDidDrag || !this.guardMode) {
          const nextX = e.clientX + this.dragOffsetX;
          const nextY = e.clientY + this.dragOffsetY;
          this.pet.vx = (nextX - this.pet.x) * 28;
          this.pet.vy = (nextY - this.pet.y) * 28;
          this.pet.x = nextX;
          this.pet.y = nextY;
          if (Math.abs(this.pet.vx) > 40) {
            this.pet.facing = this.pet.vx > 0 ? 1 : -1;
          }
        }
      } else if (this.draggingHouse) {
        const prevX = this.doghouse.x;
        this.doghouse.x = Math.max(85, Math.min(this.screenW - 85, e.clientX + this.houseDragOffsetX));
        if (this.pet.onRoof) {
          this.pet.x += this.doghouse.x - prevX;
        }
      } else if (this.draggingPanel) {
        const dp = this.draggingPanel;
        const left = Math.max(8, Math.min(this.screenW - 356, e.clientX - dp.offX));
        const top = Math.max(8, Math.min(this.screenH - 120, e.clientY - dp.offY));
        this.controlPanelEl.style.left = `${left}px`;
        this.controlPanelEl.style.top = `${top}px`;
        this.controlPanelEl.style.right = 'auto';
        this.controlPanelEl.style.bottom = 'auto';
      } else if (this.draggingNote) {
        const dn = this.draggingNote;
        dn.el.style.left = `${Math.max(8, Math.min(this.screenW - 250, e.clientX - dn.offX))}px`;
        dn.el.style.top = `${Math.max(8, Math.min(this.screenH - 150, e.clientY - dn.offY))}px`;
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.isDraggingPet) {
        const wasClickInGuard = this.guardMode && !this.petDidDrag;
        this.isDraggingPet = false;
        this.petMouseDownPos = null;
        this.petDidDrag = false;

        if (wasClickInGuard) {
          // ¡Clic corto en Snoopy durante el bloqueo -> abre su globito "¿Contraseña? 🐾"!
          this._openGuardBubble('¿Contraseña? 🐾');
        } else {
          this.falling = true;
          this.pet.groundY = this.taskbarY;
          this.pet.state = this.guardMode ? 'guard_patrol' : 'walk';
          this.pet.stateTimer = 2.0;
        }
      }
      if (this.draggingHouse) {
        this.draggingHouse = false;
      }
      if (this.draggingNote) {
        const wasCustom = Boolean(this.draggingNote.isCustom);
        this.draggingNote = null;
        if (wasCustom) this._saveCustomNotes();
      }
      if (this.draggingPanel) {
        this.draggingPanel = null;
      }
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.customNoteOpen) {
          this._closeCustomNoteModal();
          return;
        }
        if (this.guardBubbleOpen) {
          this._closeGuardBubble();
          return;
        }
        if (this.panelOpen) {
          this._closeControlPanel();
          return;
        }
        if (this.radialOpen) {
          this._closeHouseRadial();
          return;
        }
        if (this.pet.state === 'grab_cursor' || this.pet.state === 'stalk') {
          this._releaseCursorSurprised();
        }
        if (this.menuOpen) this._closeContextMenu();
      }
    });

    // Eventos del Panel Visual de Control (pestañas, botones y arrastre)
    if (this.controlPanelEl) {
      this.panelCloseBtnEl.addEventListener('click', () => this._closeControlPanel());
      this.panelHeaderEl.addEventListener('mousedown', (e) => {
        if (e.target.closest('#panel-close-btn')) return;
        const rect = this.controlPanelEl.getBoundingClientRect();
        this.draggingPanel = { offX: e.clientX - rect.left, offY: e.clientY - rect.top };
      });
      this.controlPanelEl.addEventListener('click', (e) => {
        const tab = e.target.closest('.panel-tab');
        if (tab) {
          const target = tab.dataset.tab;
          this.controlPanelEl.querySelectorAll('.panel-tab').forEach((t) => {
            t.classList.toggle('active', t === tab);
          });
          this.controlPanelEl.querySelectorAll('.panel-body').forEach((b) => {
            b.classList.toggle('active', b.dataset.panel === target);
          });
          return;
        }
        const btn = e.target.closest('[data-cmd]');
        if (btn) {
          this._handleCommand(btn.dataset.cmd);
          this._syncPanelUI();
        }
      });
    }

    this.contextMenuEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cmd]');
      if (!btn) return;
      this._handleCommand(btn.dataset.cmd);
      this._closeContextMenu();
    });

    document.addEventListener('mousedown', (e) => {
      if (this.menuOpen && !this.contextMenuEl.contains(e.target)) {
        this._closeContextMenu();
      }
    });

    // Globito minimalista de contraseña encima de Snoopy (con frases según lo que escribas!)
    if (this.guardBubbleEl) {
      this.guardBubbleEl.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!this.guardMode || !window.snoopyAPI) return;
        const entered = this.guardInputEl.value;
        const ok = await window.snoopyAPI.verifyPassword(entered);
        if (ok) {
          this._unlockWithSalute();
        } else {
          this.guardAttempts++;
          const reply = this._getGuardReply(entered, this.guardAttempts);
          this.guardBubbleMsgEl.textContent = reply;
          this.guardInputEl.value = '';
          this.guardInputEl.focus();
          this.guardBubbleEl.classList.remove('shake');
          void this.guardBubbleEl.offsetWidth;
          this.guardBubbleEl.classList.add('shake');
          this._triggerSquash(1.12, 0.9);
          this._spawnBang('!');
          // Alternar entre silbato y cara enojada según los intentos fallidos!
          if (this.guardAttempts % 2 === 1) {
            this.pet.policePose = 'whistle';
            this.pet.policePoseTimer = 1.1;
            this.sound.playWhistle();
          } else {
            this.pet.policePose = 'angry';
            this.pet.policePoseTimer = 1.4;
            this.sound.playBark();
          }
        }
      });
    }

    // Modal de crear / cambiar contraseña
    if (this.pwdSetupCardEl) {
      this.pwdCancelBtnEl.addEventListener('click', () => this._closePasswordSetup());
      this.pwdSetupCardEl.addEventListener('submit', async (e) => {
        e.preventDefault();
        const p1 = this.pwdNewInputEl.value.trim();
        const p2 = this.pwdConfirmInputEl.value.trim();
        if (p1.length < 3) {
          this.pwdSetupErrorEl.textContent = 'Usa al menos 3 caracteres.';
          return;
        }
        if (p1 !== p2) {
          this.pwdSetupErrorEl.textContent = 'Las contraseñas no coinciden.';
          return;
        }
        if (window.snoopyAPI) {
          const saved = await window.snoopyAPI.setPassword(p1);
          if (!saved) {
            this.pwdSetupErrorEl.textContent = 'No se pudo guardar la contraseña.';
            return;
          }
        }
        const shouldLock = this.pwdSetupLockAfter;
        this._closePasswordSetup();
        if (shouldLock) {
          this._enterGuardMode();
        } else {
          this._showToast('🔑 Contraseña de Snoopy actualizada');
        }
      });
    }

    // Eventos del creador / editor de notas flotantes personalizadas
    if (this.customNoteCloseBtnEl) {
      this.customNoteCloseBtnEl.addEventListener('click', () => this._closeCustomNoteModal());
    }
    if (this.customNoteCancelBtnEl) {
      this.customNoteCancelBtnEl.addEventListener('click', () => this._closeCustomNoteModal());
    }
    if (this.customNoteOverlayEl) {
      this.customNoteOverlayEl.addEventListener('mousedown', (e) => {
        if (e.target === this.customNoteOverlayEl) this._closeCustomNoteModal();
      });
    }
    if (this.customNoteColorSwatchesEl) {
      this.customNoteColorSwatchesEl.addEventListener('click', (e) => {
        const sw = e.target.closest('.color-swatch');
        if (!sw) return;
        this.customNoteColor = sw.dataset.color || 'yellow';
        this.customNoteColorSwatchesEl.querySelectorAll('.color-swatch').forEach((b) => {
          b.classList.toggle('active', b === sw);
        });
      });
    }
    if (this.customNoteTextInputEl) {
      this.customNoteTextInputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          if (this.customNoteCardEl) this.customNoteCardEl.requestSubmit();
        }
      });
      this.customNoteTextInputEl.addEventListener('input', () => {
        if (this.customNoteCardEl) {
          this._handleTypingBoxSignal(this.customNoteCardEl.getBoundingClientRect(), true);
        }
      });
    }
    if (this.customNoteTitleInputEl) {
      this.customNoteTitleInputEl.addEventListener('input', () => {
        if (this.customNoteCardEl) {
          this._handleTypingBoxSignal(this.customNoteCardEl.getBoundingClientRect(), true);
        }
      });
    }
    if (this.customNoteCardEl) {
      this.customNoteCardEl.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = (this.customNoteTitleInputEl.value || '').trim() || 'Mi nota 🐾';
        const body = (this.customNoteTextInputEl.value || '').trim();
        if (!body) {
          this.customNoteTextInputEl.focus();
          return;
        }
        const color = this.customNoteColor || 'yellow';
        const deliverBySnoopy = Boolean(this.customNoteDeliverChkEl && this.customNoteDeliverChkEl.checked);

        if (this.editingNoteObj) {
          const n = this.editingNoteObj;
          n.title = title;
          n.body = body;
          n.color = color;
          n.el.className = `snoopy-note user-custom-note color-${color}`;
          const tEl = n.el.querySelector('.snoopy-note-title');
          const bEl = n.el.querySelector('.snoopy-note-body');
          if (tEl) tEl.textContent = `📌 ${title}`;
          if (bEl) bEl.textContent = body;
          this._saveCustomNotes();
          this._closeCustomNoteModal();
          this._showToast('✏️ Nota actualizada');
        } else {
          this._closeCustomNoteModal();
          if (deliverBySnoopy && !this.guardMode) {
            this.pet.pendingCustomNote = {
              id: `cn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
              title,
              body,
              color
            };
            this._startBringItem('custom');
            this._showToast('🐾 ¡Snoopy va por tu nota personalizada!');
          } else {
            const existingCustom = this.notes.filter((n) => n.isCustom).length;
            const x = Math.max(
              24,
              Math.min(this.screenW - 270, this.doghouse.x - 270 - (existingCustom % 3) * 26)
            );
            const y = Math.max(
              70,
              Math.min(this.taskbarY - 220, this.doghouse.y - 290 - (existingCustom % 3) * 22)
            );
            this._createCustomFloatingNote({
              id: `cn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
              title,
              body,
              color,
              x,
              y
            });
            this.sound.playTypewriter();
            this._showToast('📌 Nota flotante creada');
          }
        }
      });
    }

    // Eventos de la tarjeta flotante de actualizaciones
    const hideUpdateBanner = () => {
      this.updateBannerOpen = false;
      if (this.updateBannerEl) this.updateBannerEl.classList.remove('open');
    };
    if (this.updateCloseBtnEl) this.updateCloseBtnEl.addEventListener('click', hideUpdateBanner);
    if (this.updateLaterBtnEl) this.updateLaterBtnEl.addEventListener('click', hideUpdateBanner);
    if (this.updatePrimaryBtnEl) {
      this.updatePrimaryBtnEl.addEventListener('click', () => {
        if (!window.snoopyAPI) return;
        if (this.updateInfo.status === 'downloaded') {
          window.snoopyAPI.installUpdate();
        } else if (this.updateInfo.status === 'available') {
          if (this.updateInfo.canDirectDownload) {
            this.updatePrimaryBtnEl.disabled = true;
            this.updatePrimaryBtnEl.textContent = '⏳ Descargando...';
            window.snoopyAPI.downloadUpdate();
          } else if (this.updateInfo.releaseUrl) {
            window.snoopyAPI.openExternal(this.updateInfo.releaseUrl);
            hideUpdateBanner();
          }
        }
      });
    }
  }

  _setupIPC() {
    if (!window.snoopyAPI) return;

    window.snoopyAPI.onScreenMetrics((metrics) => {
      this.screenW = metrics.width;
      this.screenH = metrics.height;
      this.taskbarY = metrics.taskbarY;
      this.doghouse.y = this.taskbarY;
      this.doghouse.x = Math.min(this.doghouse.x, this.screenW - 95);
      if (this.foodBowl.visible) this.foodBowl.y = this.taskbarY;

      if (!this.isDraggingPet && !this.falling && !this.pet.onRoof) {
        this.pet.groundY = Math.min(this.pet.groundY, this.taskbarY);
        if (this.pet.y > this.taskbarY) this.pet.y = this.taskbarY;
      } else if (this.pet.onRoof) {
        this.pet.y = this._getRoofTopY();
        this.pet.groundY = this.pet.y;
      }
      this.renderer.resize(this.screenW, this.screenH);
    });

    window.snoopyAPI.onCursorUpdate((pt) => {
      const dx = pt.x - this.cursor.x;
      const dy = pt.y - this.cursor.y;
      this.lastCursor.x = this.cursor.x;
      this.lastCursor.y = this.cursor.y;
      this.cursor.x = pt.x;
      this.cursor.y = pt.y;
      this.cursor.vx = dx * 60;
      this.cursor.vy = dy * 60;

      // Detectar lucha del usuario para soltar el cursor al instante
      if (this.pet.state === 'grab_cursor' && this.pet.lastSetCursorX !== null) {
        const diffX = pt.x - this.pet.lastSetCursorX;
        const diffY = pt.y - this.pet.lastSetCursorY;
        const dist = Math.hypot(diffX, diffY);
        if (dist > 34) {
          this.pet.grabStruggle += dist * 0.03;
          if (this.pet.grabStruggle > 10) {
            this._releaseCursorSurprised();
          }
        }
      }

      // Detectar caricias sobre la cabeza
      if (
        !this.isDraggingPet &&
        this.petCooldown <= 0 &&
        this.pet.state !== 'grab_cursor' &&
        this.pet.state !== 'drag_note' &&
        this.pet.state !== 'eat' &&
        !this.pet.jump &&
        this._isPointOnPetHead(pt.x, pt.y)
      ) {
        const moveDist = Math.hypot(dx, dy);
        if (moveDist > 2 && moveDist < 42) {
          this.petStrokeAccum += moveDist;
          if (this.petStrokeAccum > 135) {
            this.petStrokeAccum = 0;
            this.petCooldown = 5.5;
            this._triggerPetted();
          }
        }
      } else {
        this.petStrokeAccum = Math.max(0, this.petStrokeAccum - 2.5);
      }

      this._updateHouseRadial(pt.x, pt.y);
      this._updateClickThrough(pt.x, pt.y);
    });

    window.snoopyAPI.onCommand((cmd) => this._handleCommand(cmd));

    if (window.snoopyAPI.onTypingBoxUpdate) {
      window.snoopyAPI.onTypingBoxUpdate((data) => {
        if (!data || !data.active) {
          this.typingWatcher.active = false;
          return;
        }
        this._handleTypingBoxSignal(data, false);
      });
    }

    if (window.snoopyAPI.getAppInfo) {
      window.snoopyAPI.getAppInfo().then((info) => {
        if (!info) return;
        this.appVersion = info.version || '1.0.0';
        this.autoLaunchEnabled = Boolean(info.autoLaunch);
        this.isPackagedApp = Boolean(info.isPackaged);
        if (this.versionLabelEl) {
          this.versionLabelEl.textContent = `Snoopy v${this.appVersion}`;
        }
        this._syncPanelUI();
      });
    }

    if (window.snoopyAPI.onAutoLaunchChanged) {
      window.snoopyAPI.onAutoLaunchChanged((enabled) => {
        this.autoLaunchEnabled = Boolean(enabled);
        this._syncPanelUI();
      });
    }

    if (window.snoopyAPI.onUpdateEvent) {
      window.snoopyAPI.onUpdateEvent((payload) => this._handleUpdateEvent(payload));
    }
  }

  _handleUpdateEvent(payload) {
    if (!payload) return;
    const status = payload.status || 'idle';
    this.updateInfo = { ...this.updateInfo, ...payload };

    if (this.checkUpdateBtnEl) {
      this.checkUpdateBtnEl.disabled = status === 'checking' || status === 'downloading';
      this.checkUpdateBtnEl.textContent =
        status === 'checking'
          ? '⏳ Buscando...'
          : status === 'downloading'
            ? `⬇ ${payload.percent || 0}%`
            : '🔄 Buscar actualizaciones';
    }

    if (status === 'checking' && payload.manual) {
      this._showToast('🔄 Buscando actualizaciones de Snoopy...');
    } else if (status === 'up-to-date') {
      if (payload.manual) {
        this._showToast(payload.note || `✓ Snoopy ya está actualizado (v${this.appVersion})`);
      }
    } else if (status === 'available') {
      const ver = payload.version || 'nueva';
      if (this.updateHeadingEl) this.updateHeadingEl.textContent = `¡Snoopy v${ver} disponible!`;
      if (this.updateMsgEl) {
        this.updateMsgEl.textContent = payload.canDirectDownload
          ? 'Hay una versión nueva con mejoras y sorpresas. ¿La descargamos ahora?'
          : 'Hay una versión nueva publicada en GitHub Releases.';
      }
      if (this.updateProgressWrapEl) this.updateProgressWrapEl.classList.remove('visible');
      if (this.updatePrimaryBtnEl) {
        this.updatePrimaryBtnEl.disabled = false;
        this.updatePrimaryBtnEl.textContent = payload.canDirectDownload
          ? '⬇ Descargar ahora'
          : '🌐 Abrir descarga';
      }
      if (this.updateBannerEl) this.updateBannerEl.classList.add('open');
      this.updateBannerOpen = true;
      this.pet.speechStyle = 'thought';
      this.pet.speechText = `¡LLEGÓ SNOOPY v${ver}!\n¡TENGO NOVEDADES! ✨`;
      this.pet.speechMaxTimer = 5.0;
      this.pet.speechTimer = 5.0;
      this._triggerSquash(0.88, 1.15);
      this.sound.playHeart();
    } else if (status === 'downloading') {
      const pct = payload.percent || 0;
      if (this.updateHeadingEl) this.updateHeadingEl.textContent = `Descargando v${this.updateInfo.version || ''}...`;
      if (this.updateMsgEl) this.updateMsgEl.textContent = `Progreso de descarga: ${pct}%`;
      if (this.updateProgressWrapEl) this.updateProgressWrapEl.classList.add('visible');
      if (this.updateProgressBarEl) this.updateProgressBarEl.style.width = `${pct}%`;
      if (this.updatePrimaryBtnEl) {
        this.updatePrimaryBtnEl.disabled = true;
        this.updatePrimaryBtnEl.textContent = `⏳ ${pct}%`;
      }
      if (this.updateBannerEl) this.updateBannerEl.classList.add('open');
      this.updateBannerOpen = true;
    } else if (status === 'downloaded') {
      const ver = payload.version || this.updateInfo.version || 'nueva';
      if (this.updateHeadingEl) this.updateHeadingEl.textContent = `✨ ¡Snoopy v${ver} lista!`;
      if (this.updateMsgEl) {
        this.updateMsgEl.textContent = 'La actualización ya se descargó. Reinicia Snoopy para instalarla al instante.';
      }
      if (this.updateProgressWrapEl) this.updateProgressWrapEl.classList.add('visible');
      if (this.updateProgressBarEl) this.updateProgressBarEl.style.width = '100%';
      if (this.updatePrimaryBtnEl) {
        this.updatePrimaryBtnEl.disabled = false;
        this.updatePrimaryBtnEl.textContent = '✨ Reiniciar e instalar';
      }
      if (this.updateBannerEl) this.updateBannerEl.classList.add('open');
      this.updateBannerOpen = true;
      this.sound.playBell(true);
    } else if (status === 'error') {
      if (payload.manual) {
        this._showToast(`⚠️ ${payload.message || 'No se pudo comprobar actualizaciones'}`);
      }
    }
  }

  _updateClickThrough(cx, cy) {
    if (!window.snoopyAPI) return;
    if (this.guardMode || this.pwdSetupOpen || this.customNoteOpen) {
      if (this.ignoreMouse) {
        this.ignoreMouse = false;
        window.snoopyAPI.setIgnoreMouse(false);
      }
      return;
    }
    let interactive = false;

    if (this.isDraggingPet || this.draggingHouse || this.draggingNote || this.draggingPanel || this.menuOpen) {
      interactive = true;
    } else if (this.radialOpen) {
      const allRadial = [...this.radialPrimaryEls, ...this.radialSubEls];
      for (const el of allRadial) {
        const rr = el.getBoundingClientRect();
        if (cx >= rr.left - 10 && cx <= rr.right + 10 && cy >= rr.top - 10 && cy <= rr.bottom + 10) {
          interactive = true;
          break;
        }
      }
    }
    if (!interactive && this.updateBannerOpen && this.updateBannerEl) {
      const ur = this.updateBannerEl.getBoundingClientRect();
      if (cx >= ur.left - 4 && cx <= ur.right + 4 && cy >= ur.top - 4 && cy <= ur.bottom + 4) {
        interactive = true;
      }
    }
    if (!interactive && this.panelOpen && this.controlPanelEl) {
      const pr = this.controlPanelEl.getBoundingClientRect();
      if (cx >= pr.left - 4 && cx <= pr.right + 4 && cy >= pr.top - 4 && cy <= pr.bottom + 4) {
        interactive = true;
      }
    }
    if (!interactive && (this._isPointOnPet(cx, cy) || this._isPointOnDoghouse(cx, cy))) {
      interactive = true;
    } else if (!interactive) {
      for (const n of this.notes) {
        const rect = n.el.getBoundingClientRect();
        if (
          cx >= rect.left - 6 &&
          cx <= rect.right + 6 &&
          cy >= rect.top - 6 &&
          cy <= rect.bottom + 6
        ) {
          interactive = true;
          break;
        }
      }
    }

    const shouldIgnore = !interactive;
    if (shouldIgnore !== this.ignoreMouse) {
      this.ignoreMouse = shouldIgnore;
      window.snoopyAPI.setIgnoreMouse(shouldIgnore);
    }
  }

  _getDoghouseHub() {
    return {
      x: this.doghouse.x,
      y: this.doghouse.y - 62 * this.doghouse.scale
    };
  }

  _computeArcRange(hubX, count, radius) {
    // Arco amplio alrededor de la casita roja con espacio generoso entre cada círculo
    let startDeg = -168;
    let endDeg = -12;
    if (hubX > this.screenW - (radius + 64)) {
      // Casita cerca del borde derecho -> abanico amplio hacia arriba e izquierda
      startDeg = -182;
      endDeg = -66;
    } else if (hubX < radius + 64) {
      // Casita cerca del borde izquierdo -> abanico amplio hacia arriba y derecha
      startDeg = -114;
      endDeg = 2;
    }
    const angles = [];
    for (let i = 0; i < count; i++) {
      const ratio = count === 1 ? 0.5 : i / (count - 1);
      angles.push((startDeg + (endDeg - startDeg) * ratio) * (Math.PI / 180));
    }
    return angles;
  }

  _updateHouseRadial(cx, cy) {
    if (!this.radialMenuEl) return;
    const canShow =
      this.doghouse.visible &&
      !this.guardMode &&
      !this.pwdSetupOpen &&
      !this.customNoteOpen &&
      !this.draggingHouse &&
      !this.isDraggingPet &&
      !this.menuOpen;

    if (!canShow) {
      if (this.radialOpen) this._closeHouseRadial();
      return;
    }

    const hub = this._getDoghouseHub();
    const dist = Math.hypot(cx - hub.x, cy - hub.y);
    const nearHouse = this._isPointOnDoghouse(cx, cy) || dist <= 88 * this.doghouse.scale;

    if (!this.radialOpen) {
      if (nearHouse) {
        this._openHouseRadial();
      }
      return;
    }

    // Detectar qué círculo primario está tocando el cursor (funciona a 60Hz incluso sin foco de ventana!)
    for (const el of this.radialPrimaryEls) {
      const rr = el.getBoundingClientRect();
      if (cx >= rr.left - 8 && cx <= rr.right + 8 && cy >= rr.top - 8 && cy <= rr.bottom + 8) {
        const grp = this.radialGroups.find((g) => g.id === el.dataset.groupId);
        if (grp && this.radialActiveGroup !== grp.id) {
          this._openRadialSubGroup(grp);
        }
        break;
      }
    }

    // Mientras esté abierto, verificar si el cursor sigue sobre la casita o dentro de la zona del menú radial
    let inside = nearHouse || (dist <= (this.radialActiveGroup ? 265 : 190) && cy <= this.doghouse.y + 16);
    if (!inside) {
      const allRadial = [...this.radialPrimaryEls, ...this.radialSubEls];
      for (const el of allRadial) {
        const rr = el.getBoundingClientRect();
        if (cx >= rr.left - 18 && cx <= rr.right + 18 && cy >= rr.top - 18 && cy <= rr.bottom + 18) {
          inside = true;
          break;
        }
      }
    }

    const now = performance.now();
    if (inside) {
      this.radialCloseAt = 0;
    } else if (!this.radialCloseAt) {
      this.radialCloseAt = now + 380;
    } else if (now >= this.radialCloseAt) {
      this._closeHouseRadial();
    }
  }

  _openHouseRadial() {
    if (!this.radialMenuEl || this.radialOpen) return;
    this.radialOpen = true;
    this.radialActiveGroup = null;
    this.radialCloseAt = 0;
    this.radialMenuEl.innerHTML = '';
    this.radialPrimaryEls = [];
    this.radialSubEls = [];

    const hub = this._getDoghouseHub();
    const r1 = 136 * Math.max(0.92, Math.min(1.16, this.doghouse.scale));
    const angles = this._computeArcRange(hub.x, this.radialGroups.length, r1);

    this.radialGroups.forEach((group, idx) => {
      const ang = angles[idx];
      const tx = Math.max(36, Math.min(this.screenW - 36, hub.x + Math.cos(ang) * r1));
      const ty = Math.max(38, Math.min(this.taskbarY - 28, hub.y + Math.sin(ang) * r1));

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `radial-node primary ${group.primaryClass || ''}`;
      btn.dataset.groupId = group.id;
      btn.style.left = `${hub.x}px`;
      btn.style.top = `${hub.y}px`;
      btn.style.transitionDelay = `${idx * 24}ms`;
      btn.innerHTML = `
        <span class="radial-circle">${group.icon}</span>
        <span class="radial-label">${group.label}</span>
      `;

      btn.addEventListener('mouseenter', () => {
        this.radialCloseAt = 0;
        this._openRadialSubGroup(group, ang);
      });

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (group.directCmd) {
          this._closeHouseRadial();
          this._handleCommand(group.directCmd);
        } else {
          this._openRadialSubGroup(group, ang);
        }
      });

      this.radialMenuEl.appendChild(btn);
      this.radialPrimaryEls.push(btn);

      requestAnimationFrame(() => {
        btn.style.left = `${tx}px`;
        btn.style.top = `${ty}px`;
        btn.classList.add('visible');
      });
    });
  }

  _clearRadialSubs() {
    for (const el of this.radialSubEls) el.remove();
    this.radialSubEls = [];
  }

  _openRadialSubGroup(group, parentAngle) {
    if (!this.radialOpen || !this.radialMenuEl) return;
    if (this.radialActiveGroup === group.id) return;
    this.radialActiveGroup = group.id;

    this.radialPrimaryEls.forEach((el) => {
      el.classList.toggle('active', el.dataset.groupId === group.id);
    });
    this._clearRadialSubs();

    const hub = this._getDoghouseHub();
    const r2 = 214 * Math.max(0.92, Math.min(1.14, this.doghouse.scale));
    const items = group.items || [];
    const angles = this._computeArcRange(hub.x, items.length, r2);

    // Origen visual: posición del círculo padre para que los sub-círculos broten de él
    const parentEl = this.radialPrimaryEls.find((el) => el.dataset.groupId === group.id);
    const startX = parentEl ? parseFloat(parentEl.style.left) || hub.x : hub.x;
    const startY = parentEl ? parseFloat(parentEl.style.top) || hub.y : hub.y;

    items.forEach((item, idx) => {
      const ang = angles[idx];
      const tx = Math.max(34, Math.min(this.screenW - 34, hub.x + Math.cos(ang) * r2));
      const ty = Math.max(36, Math.min(this.taskbarY - 26, hub.y + Math.sin(ang) * r2));

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'radial-node sub';
      btn.style.left = `${startX}px`;
      btn.style.top = `${startY}px`;
      btn.style.transitionDelay = `${idx * 18}ms`;
      const content = item.img
        ? `<img src="${item.img}" alt="${item.label}" draggable="false" />`
        : item.icon;
      btn.innerHTML = `
        <span class="radial-circle">${content}</span>
        <span class="radial-label">${item.label}</span>
      `;

      btn.addEventListener('mouseenter', () => {
        this.radialCloseAt = 0;
      });

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this._closeHouseRadial();
        this._handleCommand(item.cmd);
        this._syncPanelUI();
      });

      this.radialMenuEl.appendChild(btn);
      this.radialSubEls.push(btn);

      requestAnimationFrame(() => {
        btn.style.left = `${tx}px`;
        btn.style.top = `${ty}px`;
        btn.classList.add('visible');
      });
    });
  }

  _closeHouseRadial() {
    if (!this.radialOpen && !this.radialPrimaryEls.length) return;
    this.radialOpen = false;
    this.radialActiveGroup = null;
    this.radialCloseAt = 0;
    this._clearRadialSubs();
    for (const el of this.radialPrimaryEls) el.remove();
    this.radialPrimaryEls = [];
    if (this.radialMenuEl) this.radialMenuEl.innerHTML = '';
  }

  _openCustomNoteModal(editNoteObj = null) {
    if (!this.customNoteOverlayEl || this.guardMode) return;
    this._closeHouseRadial();
    this._closeContextMenu();
    this.editingNoteObj = editNoteObj;
    this.customNoteOpen = true;

    if (editNoteObj) {
      if (this.customNoteHeadingEl) this.customNoteHeadingEl.textContent = '✏️ Editar nota flotante';
      if (this.customNoteSaveBtnEl) this.customNoteSaveBtnEl.textContent = '💾 Guardar cambios';
      if (this.customNoteDeliverWrapEl) this.customNoteDeliverWrapEl.style.display = 'none';
      this.customNoteTitleInputEl.value = editNoteObj.title || '';
      this.customNoteTextInputEl.value = editNoteObj.body || '';
      this.customNoteColor = editNoteObj.color || 'yellow';
    } else {
      if (this.customNoteHeadingEl) this.customNoteHeadingEl.textContent = '✏️ Nueva nota flotante';
      if (this.customNoteSaveBtnEl) this.customNoteSaveBtnEl.textContent = '📌 Pegar nota';
      if (this.customNoteDeliverWrapEl) this.customNoteDeliverWrapEl.style.display = 'flex';
      if (this.customNoteDeliverChkEl) this.customNoteDeliverChkEl.checked = false;
      this.customNoteTitleInputEl.value = '';
      this.customNoteTextInputEl.value = '';
      this.customNoteColor = 'yellow';
    }

    if (this.customNoteColorSwatchesEl) {
      this.customNoteColorSwatchesEl.querySelectorAll('.color-swatch').forEach((b) => {
        b.classList.toggle('active', b.dataset.color === this.customNoteColor);
      });
    }

    this.customNoteOverlayEl.classList.add('active');
    if (window.snoopyAPI) {
      this.ignoreMouse = false;
      window.snoopyAPI.focusWindow();
    }
    setTimeout(() => {
      if (this.customNoteTextInputEl) this.customNoteTextInputEl.focus();
    }, 35);
  }

  _closeCustomNoteModal() {
    this.customNoteOpen = false;
    this.editingNoteObj = null;
    if (this.customNoteOverlayEl) this.customNoteOverlayEl.classList.remove('active');
  }

  _saveCustomNotes() {
    try {
      const payload = this.notes
        .filter((n) => n.isCustom)
        .map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          color: n.color,
          x: parseFloat(n.el.style.left) || 120,
          y: parseFloat(n.el.style.top) || 120
        }));
      localStorage.setItem('snoopy_custom_notes_v1', JSON.stringify(payload));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  _restoreCustomNotes() {
    try {
      const raw = localStorage.getItem('snoopy_custom_notes_v1');
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return;
      for (const item of list.slice(0, 12)) {
        if (!item || !item.body) continue;
        const safeX = Math.max(12, Math.min(this.screenW - 260, Number(item.x) || 140));
        const safeY = Math.max(24, Math.min(this.taskbarY - 140, Number(item.y) || 140));
        this._createCustomFloatingNote(
          {
            id: item.id || `cn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
            title: String(item.title || 'Mi nota 🐾'),
            body: String(item.body),
            color: ['yellow', 'cream', 'pink', 'blue'].includes(item.color) ? item.color : 'yellow',
            x: safeX,
            y: safeY
          },
          { skipSave: true }
        );
      }
    } catch {
      // Ignorar errores de parseo
    }
  }

  _createCustomFloatingNote(data, opts = {}) {
    const color = ['yellow', 'cream', 'pink', 'blue'].includes(data.color) ? data.color : 'yellow';
    const el = document.createElement('div');
    el.className = `snoopy-note user-custom-note color-${color}${opts.draggingIn ? ' dragging-in' : ''}`;
    el.style.left = `${data.x}px`;
    el.style.top = `${data.y}px`;
    el.innerHTML = `
      <div class="snoopy-note-header">
        <span class="snoopy-note-title"></span>
        <div class="snoopy-note-header-btns">
          <button type="button" class="snoopy-note-edit" title="Editar nota">✎</button>
          <button type="button" class="snoopy-note-close" title="Cerrar nota">×</button>
        </div>
      </div>
      <div class="snoopy-note-body"></div>
    `;
    el.querySelector('.snoopy-note-title').textContent = `📌 ${data.title}`;
    el.querySelector('.snoopy-note-body').textContent = data.body;

    const noteObj = {
      el,
      isCustom: true,
      id: data.id,
      title: data.title,
      body: data.body,
      color
    };
    this.notes.push(noteObj);

    const closeNote = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.pet.activeNoteEl === el) {
        this.pet.activeNoteEl = null;
        this.pet.noteStage = null;
        this.triggerAction('walk');
      }
      if (this.draggingNote && this.draggingNote.el === el) {
        this.draggingNote = null;
      }
      el.remove();
      this.notes = this.notes.filter((n) => n !== noteObj);
      this._saveCustomNotes();
    };

    const openEdit = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._openCustomNoteModal(noteObj);
    };

    const closeBtn = el.querySelector('.snoopy-note-close');
    closeBtn.addEventListener('mousedown', closeNote);
    closeBtn.addEventListener('click', closeNote);
    el.addEventListener('contextmenu', closeNote);

    const editBtn = el.querySelector('.snoopy-note-edit');
    editBtn.addEventListener('mousedown', (e) => e.stopPropagation());
    editBtn.addEventListener('click', openEdit);
    el.querySelector('.snoopy-note-body').addEventListener('dblclick', openEdit);

    const dragHandle = el.querySelector('.snoopy-note-header');
    dragHandle.addEventListener('mousedown', (e) => {
      if (e.target.closest('.snoopy-note-close, .snoopy-note-edit')) return;
      const rect = el.getBoundingClientRect();
      this.draggingNote = {
        el,
        isCustom: true,
        offX: e.clientX - rect.left,
        offY: e.clientY - rect.top
      };
    });

    this.notesLayer.appendChild(el);
    if (!opts.skipSave) this._saveCustomNotes();
    return el;
  }

  _isPointOnPet(x, y) {
    const z = this.pet.state === 'screen_peek' ? (this.pet.peekZoom || 1) : 1;
    const s = this.pet.scale * z;
    if (this.pet.state === 'sleep') {
      return Math.abs(x - this.pet.x) <= 52 * s && y >= this.pet.y - 54 * s && y <= this.pet.y + 8;
    }
    return Math.abs(x - this.pet.x) <= 46 * s && y >= this.pet.y - 96 * s && y <= this.pet.y + 8;
  }

  _isPointOnDoghouse(x, y) {
    if (!this.doghouse.visible) return false;
    const s = this.doghouse.scale;
    return (
      Math.abs(x - this.doghouse.x) <= 68 * s &&
      y >= this.doghouse.y - 122 * s &&
      y <= this.doghouse.y + 4
    );
  }

  _isPointOnPetHead(x, y) {
    const s = this.pet.scale;
    const headX = this.pet.x + this.pet.facing * 8 * s;
    const headY = this.pet.y - 68 * s;
    return Math.hypot(x - headX, y - headY) <= 32 * s;
  }

  _openControlPanel() {
    if (!this.controlPanelEl || this.guardMode) return;
    this._closeContextMenu();
    this.panelOpen = true;
    this._syncPanelUI();
    this.controlPanelEl.classList.add('open');
    if (window.snoopyAPI) window.snoopyAPI.focusWindow();
  }

  _closeControlPanel() {
    if (!this.controlPanelEl) return;
    this.panelOpen = false;
    this.draggingPanel = null;
    this.controlPanelEl.classList.remove('open');
  }

  _toggleControlPanel() {
    if (this.panelOpen) this._closeControlPanel();
    else this._openControlPanel();
  }

  _syncPanelUI() {
    if (!this.controlPanelEl) return;
    this.controlPanelEl.querySelectorAll('.outfit-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.outfit === this.pet.outfit);
    });
    this.controlPanelEl.querySelectorAll('[data-size]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.size === this.petSizeName);
    });
    this.controlPanelEl.querySelectorAll('[data-level]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.level === this.mischiefLevel);
    });
    const setPill = (id, active, txt) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('active', active);
      el.textContent = txt;
    };
    setPill('pill-mischief', this.mischiefEnabled, this.mischiefEnabled ? '😈 Travesuras: ON' : '😈 Travesuras: OFF');
    setPill('pill-doghouse', this.doghouse.visible, this.doghouse.visible ? '🏠 Casita roja: ON' : '🏠 Casita roja: OFF');
    setPill('pill-sound', this.soundEnabled, this.soundEnabled ? '🔊 Sonidos: ON' : '🔇 Sonidos: OFF');
    setPill('pill-pause', this.paused, this.paused ? '▶ Reanudar' : '⏸ Pausar');
    setPill(
      'pill-autolaunch',
      this.autoLaunchEnabled,
      this.autoLaunchEnabled ? '🚀 Iniciar con Windows: ON' : '🚀 Iniciar con Windows: OFF'
    );
  }

  _openContextMenu(x, y) {
    this.menuOpen = true;
    this._syncMenuLabels();
    this.contextMenuEl.classList.add('open');

    const menuW = 240;
    const menuH = 470;
    const left = Math.min(this.screenW - menuW - 12, Math.max(12, x));
    const top = Math.min(this.screenH - menuH - 12, Math.max(12, y - menuH + 24));
    this.contextMenuEl.style.left = `${left}px`;
    this.contextMenuEl.style.top = `${top}px`;

    if (window.snoopyAPI) {
      this.ignoreMouse = false;
      window.snoopyAPI.setIgnoreMouse(false);
    }
  }

  _closeContextMenu() {
    this.menuOpen = false;
    this.contextMenuEl.classList.remove('open');
  }

  _syncMenuLabels() {
    const setTxt = (cmd, txt) => {
      const el = this.contextMenuEl.querySelector(`[data-cmd="${cmd}"]`);
      if (el) el.textContent = txt;
    };
    const lvlNames = { low: 'Suave', normal: 'Normal', chaos: 'Caótico' };
    setTxt(
      'toggle_mischief',
      this.mischiefEnabled ? `✓ Travesuras: Activo (${lvlNames[this.mischiefLevel]})` : '○ Travesuras: Apagado'
    );
    setTxt(
      'toggle_doghouse',
      this.doghouse.visible ? '🏠 Ocultar casita roja' : '🏠 Mostrar casita roja'
    );
    setTxt(
      'toggle_sound',
      this.soundEnabled ? '🔊 Sonidos suaves: Activos' : '🔇 Sonidos suaves: Silenciados'
    );
    setTxt(
      'toggle_style',
      this.pet.style === 'illustrated' ? '🎨 Estilo: Caricatura Ilustrada' : '✏️ Estilo: Vectorial Tira Cómica'
    );
    const outfitBtns = this.contextMenuEl.querySelectorAll('[data-outfit]');
    outfitBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.outfit === this.pet.outfit);
    });
    setTxt('toggle_pause', this.paused ? '▶ Reanudar a Snoopy' : '⏸ Pausar a Snoopy');
  }

  _showToast(msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2500);
  }

  _handleCommand(cmd) {
    switch (cmd) {
      case 'walk':
      case 'run':
      case 'happy_dance':
      case 'sleep':
      case 'sleep_doghouse':
      case 'aviator':
      case 'feed_snoopy':
      case 'chase_cursor':
      case 'sit_sniff':
      case 'steal_cursor':
      case 'bring_note':
      case 'bring_polaroid':
      case 'get_cold':
      case 'read_book':
      case 'listen_music':
      case 'christmas':
      case 'screen_peek':
      case 'loupe_inspect':
        this.triggerAction(cmd);
        break;
      case 'say_thought':
        this._triggerRandomThought();
        break;
      case 'open_custom_note':
        this._openCustomNoteModal(null);
        break;
      case 'guard_house':
        this._closeControlPanel();
        this._requestGuardHouse();
        break;
      case 'open_panel':
        this._openControlPanel();
        break;
      case 'toggle_panel':
        this._toggleControlPanel();
        break;
      case 'change_password':
        if (!this.guardMode) {
          this._closeControlPanel();
          this._openPasswordSetup(false);
        }
        break;
      case 'summon_woodstock':
        this._spawnWoodstock();
        this._showToast('¡Woodstock llegó a saludar!');
        break;
      case 'toggle_doghouse':
        this.doghouse.visible = !this.doghouse.visible;
        if (!this.doghouse.visible && this.pet.onRoof) {
          this.pet.onRoof = false;
          this.doghouse.rumble = false;
          this.falling = true;
          this.pet.groundY = this.taskbarY;
        }
        if (window.snoopyAPI) window.snoopyAPI.syncState({ doghouseVisible: this.doghouse.visible });
        this._showToast(this.doghouse.visible ? 'Casita roja visible (puedes arrastrarla)' : 'Casita roja oculta');
        break;
      case 'toggle_sound':
        this.soundEnabled = !this.soundEnabled;
        this.sound.enabled = this.soundEnabled;
        if (window.snoopyAPI) window.snoopyAPI.syncState({ soundEnabled: this.soundEnabled });
        this._showToast(this.soundEnabled ? 'Sonidos suaves activados' : 'Sonidos silenciados');
        break;
      case 'clear_notes':
        this._clearAllNotes();
        this._showToast('Notas y polaroids guardadas');
        break;
      case 'toggle_mischief':
        this.mischiefEnabled = !this.mischiefEnabled;
        if (!this.mischiefEnabled && (this.pet.state === 'stalk' || this.pet.state === 'grab_cursor')) {
          this.triggerAction('walk');
        }
        if (window.snoopyAPI) window.snoopyAPI.syncState({ mischiefEnabled: this.mischiefEnabled });
        this._showToast(
          this.mischiefEnabled ? 'Modo Travesuras ACTIVADO' : 'Modo Travesuras DESACTIVADO'
        );
        break;
      case 'mischief_low':
      case 'mischief_normal':
      case 'mischief_chaos':
        this.mischiefLevel = cmd.replace('mischief_', '');
        this.mischiefEnabled = true;
        this.mischiefCooldown = Math.min(this.mischiefCooldown, this._getNextMischiefDelay());
        if (window.snoopyAPI) {
          window.snoopyAPI.syncState({ mischiefEnabled: true, mischiefLevel: this.mischiefLevel });
        }
        this._showToast(
          this.mischiefLevel === 'chaos'
            ? 'Nivel Caótico activado (¡cuida tu mouse!)'
            : this.mischiefLevel === 'low'
              ? 'Nivel Suave activado'
              : 'Nivel Normal activado'
        );
        break;
      case 'emergency_calm':
        this.mischiefEnabled = false;
        this._cancelSpecialState();
        this.triggerAction('sit_sniff');
        if (window.snoopyAPI) window.snoopyAPI.syncState({ mischiefEnabled: false });
        this._showToast('Travesuras pausadas (Ctrl+Shift+Q)');
        break;
      case 'toggle_style':
        this.pet.style = this.pet.style === 'illustrated' ? 'vector' : 'illustrated';
        if (window.snoopyAPI) window.snoopyAPI.syncState({ style: this.pet.style });
        this._showToast(
          this.pet.style === 'illustrated' ? 'Estilo: Caricatura Ilustrada' : 'Estilo: Vectorial Tira Cómica'
        );
        break;
      case 'style_illustrated':
        this.pet.style = 'illustrated';
        if (window.snoopyAPI) window.snoopyAPI.syncState({ style: 'illustrated' });
        break;
      case 'style_vector':
        this.pet.style = 'vector';
        if (window.snoopyAPI) window.snoopyAPI.syncState({ style: 'vector' });
        break;
      case 'toggle_outfit': {
        const order = ['classic', 'puffer', 'police', 'joecool'];
        const next = order[(order.indexOf(this.pet.outfit) + 1) % order.length];
        if (next === 'puffer') {
          this.triggerAction('get_cold');
        } else {
          this.pet.outfit = next;
          if (window.snoopyAPI) window.snoopyAPI.syncState({ outfit: next });
          this._triggerSquash(1.15, 0.88);
          if (next === 'police') this.sound.playWhistle();
          else this.sound.playBark();
          this._showToast(
            next === 'joecool'
              ? '🕶️ ¡Modo Joe Cool activado!'
              : next === 'police'
                ? '👮 ¡Oficial Snoopy en servicio!'
                : '🐾 Outfit: Snoopy clásico'
          );
        }
        break;
      }
      case 'outfit_classic':
        this.pet.outfit = 'classic';
        if (window.snoopyAPI) window.snoopyAPI.syncState({ outfit: 'classic' });
        this._triggerSquash(1.12, 0.9);
        break;
      case 'outfit_puffer':
        this.triggerAction('get_cold');
        break;
      case 'outfit_police':
        this.pet.outfit = 'police';
        this.pet.policePose = 'patrol';
        if (window.snoopyAPI) window.snoopyAPI.syncState({ outfit: 'police' });
        this._triggerSquash(1.14, 0.88);
        this.sound.playWhistle();
        this._showToast('👮 ¡Oficial Snoopy en servicio!');
        break;
      case 'outfit_dino':
        this.pet.outfit = 'dino';
        if (window.snoopyAPI) window.snoopyAPI.syncState({ outfit: 'dino' });
        this._triggerSquash(1.18, 0.85);
        this.sound.playBark();
        this.pet.speechText = '¡RAWR! 🦖';
        this.pet.speechTimer = 2.2;
        this._showToast('🦖 ¡Snoopy Dinosaurio activado!');
        break;
      case 'outfit_santa':
        this.pet.outfit = 'santa';
        if (window.snoopyAPI) window.snoopyAPI.syncState({ outfit: 'santa' });
        this._triggerSquash(1.14, 0.88);
        this.sound.playBell(true);
        this._spawnSnowflakes(6);
        this.pet.speechStyle = 'thought';
        this.pet.speechText = '¡JO, JO, JO! 🔔';
        this.pet.speechMaxTimer = 2.4;
        this.pet.speechTimer = 2.4;
        this.triggerAction('walk');
        this._showToast('🎅 ¡Snoopy Papá Noel caminando!');
        break;
      case 'outfit_joecool':
        this.pet.outfit = 'joecool';
        if (window.snoopyAPI) window.snoopyAPI.syncState({ outfit: 'joecool' });
        this._triggerSquash(1.15, 0.88);
        this.sound.playBark();
        this._showToast('🕶️ ¡Modo Joe Cool activado!');
        break;
      case 'size_small':
        this.petSizeName = 'small';
        this.pet.scale = 0.78;
        this.doghouse.scale = 0.8;
        this.woodstock.scale = 0.8;
        this.foodBowl.scale = 0.82;
        if (this.pet.onRoof) this.pet.y = this._getRoofTopY();
        break;
      case 'size_normal':
        this.petSizeName = 'normal';
        this.pet.scale = 1.05;
        this.doghouse.scale = 1.0;
        this.woodstock.scale = 1.05;
        this.foodBowl.scale = 1.0;
        if (this.pet.onRoof) this.pet.y = this._getRoofTopY();
        break;
      case 'size_large':
        this.petSizeName = 'large';
        this.pet.scale = 1.38;
        this.doghouse.scale = 1.24;
        this.woodstock.scale = 1.32;
        this.foodBowl.scale = 1.25;
        if (this.pet.onRoof) this.pet.y = this._getRoofTopY();
        break;
      case 'toggle_pause':
        this.paused = !this.paused;
        if (window.snoopyAPI) window.snoopyAPI.syncState({ paused: this.paused });
        this._showToast(this.paused ? 'Snoopy pausado' : '¡Snoopy de vuelta!');
        break;
      case 'toggle_autolaunch':
        if (window.snoopyAPI && window.snoopyAPI.setAutoLaunch) {
          window.snoopyAPI.setAutoLaunch(!this.autoLaunchEnabled).then((next) => {
            this.autoLaunchEnabled = Boolean(next);
            this._syncPanelUI();
            this._showToast(
              this.autoLaunchEnabled
                ? '🚀 Snoopy se abrirá al iniciar Windows'
                : 'Inicio automático con Windows desactivado'
            );
          });
        }
        break;
      case 'check_updates':
        if (window.snoopyAPI && window.snoopyAPI.checkForUpdates) {
          window.snoopyAPI.checkForUpdates();
        }
        break;
      case 'quit':
        if (window.snoopyAPI) window.snoopyAPI.quitApp();
        break;
    }
  }

  _startJumpTo(destX, destY, onArrive) {
    this.pet.jump = {
      startX: this.pet.x,
      startY: this.pet.y,
      destX,
      destY,
      t: 0,
      duration: 0.56,
      arcHeight: 72,
      onArrive
    };
    this.pet.facing = destX >= this.pet.x ? 1 : -1;
    this._triggerSquash(0.82, 1.22);
  }

  _hopOffRoofThen(callback) {
    if (!this.pet.onRoof) {
      callback();
      return;
    }
    this.pet.onRoof = false;
    this.doghouse.rumble = false;
    const side = this.doghouse.x > this.screenW * 0.5 ? -1 : 1;
    const landX = Math.max(70, Math.min(this.screenW - 70, this.doghouse.x + side * 95));
    this._startJumpTo(landX, this.taskbarY, () => {
      this.pet.groundY = this.taskbarY;
      this._triggerSquash(1.2, 0.8);
      this.sound.playLand();
      callback();
    });
  }

  triggerAction(action) {
    this._cancelSpecialState();
    this.falling = false;

    // Si está en el techo y la nueva acción requiere bajar, primero da un saltito elegante
    const roofActions = ['sleep_doghouse', 'aviator', 'sleep'];
    if (this.pet.onRoof && !roofActions.includes(action)) {
      this._hopOffRoofThen(() => this.triggerAction(action));
      return;
    }

    if (action === 'walk') {
      this.pet.state = 'walk';
      this.pet.stateTimer = 4 + Math.random() * 4;
      this.pet.targetX = 90 + Math.random() * (this.screenW - 180);
      this.pet.targetY = Math.random() < 0.72 ? this.taskbarY : 160 + Math.random() * (this.taskbarY - 180);
    } else if (action === 'run') {
      this.pet.state = 'run';
      this.pet.stateTimer = 3 + Math.random() * 2.5;
      this.pet.targetX = 80 + Math.random() * (this.screenW - 160);
      this.pet.targetY = Math.random() < 0.65 ? this.taskbarY : 150 + Math.random() * (this.taskbarY - 170);
      this._triggerSquash(1.16, 0.86);
    } else if (action === 'happy_dance') {
      this.pet.state = 'happy_dance';
      this.pet.danceElapsed = 0;
      this.pet.danceBeatIdx = 0;
      this.pet.danceSecondJingle = false;
      this.pet.stateTimer = 8.5;
      this._triggerSquash(0.9, 1.12);
      this.sound.playHappyDance();
    } else if (action === 'sleep') {
      if (this.doghouse.visible && !this.pet.onRoof && Math.random() < 0.55) {
        this.triggerAction('sleep_doghouse');
        return;
      }
      this.pet.state = 'sleep';
      this.pet.stateTimer = 9 + Math.random() * 8;
      this.pet.vx = 0;
      this.pet.vy = 0;
    } else if (action === 'sleep_doghouse' || action === 'aviator') {
      if (!this.doghouse.visible) {
        this.doghouse.visible = true;
        if (window.snoopyAPI) window.snoopyAPI.syncState({ doghouseVisible: true });
      }
      const intent = action === 'aviator' ? 'aviator' : 'sleep';
      if (this.pet.onRoof) {
        this._arriveOnRoof(intent);
      } else {
        this.pet.state = 'go_roof';
        this.pet.roofIntent = intent;
        const approachSide = this.pet.x < this.doghouse.x ? -1 : 1;
        this.pet.targetX = Math.max(60, Math.min(this.screenW - 60, this.doghouse.x + approachSide * 85));
        this.pet.targetY = this.taskbarY;
        this.pet.stateTimer = 10;
      }
    } else if (action === 'feed_snoopy') {
      this.foodBowl.visible = true;
      this.foodBowl.amount = 1.0;
      this.foodBowl.y = this.taskbarY;
      // Colocar plato en un lugar visible lejos de la casita
      const preferredX = this.doghouse.x > this.screenW * 0.5 ? this.screenW * 0.35 : this.screenW * 0.65;
      this.foodBowl.x = Math.max(90, Math.min(this.screenW - 90, preferredX + (Math.random() - 0.5) * 160));
      this.pet.state = 'go_eat';
      this.pet.targetX = this.foodBowl.x - 36 * this.pet.scale;
      this.pet.targetY = this.taskbarY;
      this.pet.stateTimer = 10;
      this._spawnBang('!');
      this.sound.playBark();
      this._showToast('¡Hora de comer! Snoopy corre hacia su plato');
    } else if (action === 'chase_cursor') {
      this.pet.state = 'chase_cursor';
      this.pet.stateTimer = 5.5 + Math.random() * 2.5;
      this.sound.playBark();
    } else if (action === 'sit_sniff') {
      this.pet.state = 'sit_sniff';
      this.pet.stateTimer = 4 + Math.random() * 3.5;
      this.pet.vx = 0;
      this.pet.vy = 0;
      this._triggerSquash(1.12, 0.88);
    } else if (action === 'steal_cursor') {
      this.pet.state = 'stalk';
      this.pet.stateTimer = 7.0;
      this.pet.grabStruggle = 0;
      this._spawnBang('!');
      this.sound.playMischief();
    } else if (action === 'bring_note') {
      this._startBringItem('note');
    } else if (action === 'bring_polaroid') {
      this._startBringItem('polaroid');
    } else if (action === 'read_book') {
      this.pet.state = 'read_book';
      this.pet.stateTimer = 8 + Math.random() * 6;
      this.pet.vx = 0;
      this.pet.vy = 0;
      this.pet.speechText = '📖 Un buen libro...';
      this.pet.speechTimer = 2.2;
    } else if (action === 'listen_music') {
      this.pet.state = 'listen_music';
      this.pet.stateTimer = 8 + Math.random() * 6;
      this.pet.vx = 0;
      this.pet.vy = 0;
      this.pet.speechText = '🎧 Qué temazo... ♪';
      this.pet.speechTimer = 2.2;
      this.sound.playHappyDance();
    } else if (action === 'christmas') {
      // Secuencia navideña de 12 cuadros reales: se pone el traje de Santa -> toca la campana dorada!
      this.pet.state = 'christmas';
      this.pet.christmasElapsed = 0;
      this.pet.christmasFrame = 1;
      this.pet.christmasStepIdx = 0;
      this.pet.stateTimer = 10.6;
      this.pet.vx = 0;
      this.pet.vy = 0;
      this.pet.speechStyle = 'thought';
      this.pet.speechText = '¡ES NAVIDAD! 🎄';
      this.pet.speechMaxTimer = 2.6;
      this.pet.speechTimer = 2.6;
      this.sound.playHeart();
      this._spawnSnowflakes(6);
    } else if (action === 'loupe_inspect') {
      // Modo manual: Snoopy saca su lupa y camina cerca del cursor (o del último cuadro de texto) para inspeccionar
      const refRect =
        this.typingWatcher.active && this.typingWatcher.rect
          ? this.typingWatcher.rect
          : {
              left: this.cursor.x - 30,
              top: this.cursor.y - 20,
              right: this.cursor.x + 30,
              bottom: this.cursor.y + 20
            };
      this._startLoupeInspect(refRect, true);
    } else if (action === 'screen_peek') {
      // 4 fases: 1) Se queda quieto curioso -> 2) Se acerca caminando a la pantalla ->
      //          3) Se queda pegado mirando la pantalla -> 4) Se despega y vuelve atrás!
      this.pet.state = 'screen_peek';
      this.pet.peekElapsed = 0;
      this.pet.peekPhase = 1;
      this.pet.peekZoom = 1;
      this.pet.peekStartX = this.pet.x;
      this.pet.peekStartY = this.pet.y;
      // Asegurar que quede bien visible sin pegarse demasiado a un borde extremo
      this.pet.peekTargetX = Math.max(190, Math.min(this.screenW - 190, this.pet.x));
      this.pet.stateTimer = 10.2;
      this.pet.vx = 0;
      this.pet.vy = 0;
      this._spawnBang('?');
      this.pet.speechStyle = 'thought';
      this.pet.speechText = '¿Mmm... qué haces?';
      this.pet.speechMaxTimer = 1.6;
      this.pet.speechTimer = 1.6;
    } else if (action === 'get_cold') {
      // Secuencia completa "¡Hace frío!": tiembla -> saca chaqueta de caja -> se la pone -> gorrito -> camina con chaqueta!
      this.pet.state = 'get_cold';
      this.pet.coldElapsed = 0;
      this.pet.coldStepTriggered = 1;
      this.pet.stateTimer = 5.55;
      this.pet.vx = 0;
      this.pet.vy = 0;
      this.pet.speechText = '¡Hace frío! 🥶';
      this.pet.speechTimer = 2.1;
      this.sound.playShiver();
      this._spawnSnowflakes(7);
    }
  }

  async _requestGuardHouse() {
    if (this.guardMode) return;
    this._closeContextMenu();
    const hasPwd = window.snoopyAPI ? await window.snoopyAPI.hasPassword() : true;
    if (!hasPwd) {
      this._openPasswordSetup(true);
    } else {
      this._enterGuardMode();
    }
  }

  _openPasswordSetup(lockAfter) {
    this.pwdSetupOpen = true;
    this.pwdSetupLockAfter = Boolean(lockAfter);
    this.pwdSetupErrorEl.textContent = '';
    this.pwdNewInputEl.value = '';
    this.pwdConfirmInputEl.value = '';
    this.pwdSetupTitleEl.textContent = lockAfter ? 'Crea tu contraseña' : 'Cambiar contraseña';
    this.pwdSaveBtnEl.textContent = lockAfter ? 'Guardar y cuidar la casa' : 'Guardar contraseña';
    this.pwdSetupOverlayEl.classList.add('active');
    if (window.snoopyAPI) {
      this.ignoreMouse = false;
      window.snoopyAPI.focusWindow();
    }
    setTimeout(() => this.pwdNewInputEl.focus(), 60);
  }

  _closePasswordSetup() {
    this.pwdSetupOpen = false;
    this.pwdSetupLockAfter = false;
    this.pwdSetupOverlayEl.classList.remove('active');
  }

  _getGuardReply(rawInput, attempts) {
    const txt = String(rawInput || '').trim().toLowerCase();
    if (!txt) return '¿No vas a decir nada? 🤨';
    if (/hola|hi|hello|buenas|hey/.test(txt)) return '¡Hola! Pero sin la clave no pasas 🐾';
    if (/comida|galleta|hueso|cena|croqueta|pizza|hambre/.test(txt)) {
      return 'Mmm... tentador, ¡pero no me sobornas! 🦴';
    }
    if (/porfa|please|favor|plis/.test(txt)) return 'Ni con "por favor", ¡tengo órdenes! 🛡️';
    if (/snoopy|perro|beagle/.test(txt)) return '¡Ese soy yo! Pero esa no es la clave 😎';
    if (/woodstock|pajaro|pájaro/.test(txt)) return 'Woodstock tampoco sabe la clave 🐤';
    if (/baron|barón|rojo|avion|avión/.test(txt)) return '¡¿El Barón Rojo?! ¡Alerta máxima! ✈️';
    if (/123|admin|password|clave|contraseña|contrasena|0000|qwerty/.test(txt)) {
      return '¿En serio probaste eso? Intenta otra 🤨';
    }
    if (/guapo|lindo|bonito|te quiero|amo/.test(txt)) {
      this._spawnHearts(3);
      return 'Aww gracias ♥... ¡pero sigo vigilando!';
    }
    if (/abre|dejame|déjame|sal|quita|quitate|quítate/.test(txt)) {
      return '¡Solo me muevo con la contraseña! 😤';
    }

    const fallbacks = [
      'Mmm... esa no es. Prueba otra 🐾',
      'Nop, sigo cuidando la casa 🛡️',
      '¿Seguro que eres el dueño? 🤨',
      '¡Alto ahí, intruso! ¡Llamaré a Woodstock! 🐤',
      'Frío, frío... ni cerca 🥶'
    ];
    return fallbacks[(attempts - 1) % fallbacks.length];
  }

  _positionGuardBubble() {
    if (!this.guardBubbleEl || !this.guardBubbleOpen) return;
    const bw = 228;
    const bh = this.guardBubbleEl.offsetHeight || 86;
    const left = Math.max(14, Math.min(this.screenW - bw - 14, this.pet.x - bw * 0.5));
    const top = Math.max(14, this.pet.y - 118 * this.pet.scale - bh);
    this.guardBubbleEl.style.left = `${left}px`;
    this.guardBubbleEl.style.top = `${top}px`;
  }

  _openGuardBubble(msg = '¡Alto! ¿Contraseña? ✋') {
    if (!this.guardMode || !this.guardBubbleEl) return;
    this.guardBubbleOpen = true;
    this.pet.speechText = '';
    this.pet.speechTimer = 0;
    this.pet.state = 'idle';
    this.pet.policePose = 'halt'; // Mano levantada "¡Alto!"
    this.pet.policePoseTimer = 0;
    this.pet.vx = 0;
    this.pet.vy = 0;
    this.guardBubbleMsgEl.textContent = msg;
    this.guardInputEl.value = '';
    this.guardBubbleEl.classList.add('active');
    this._positionGuardBubble();
    if (window.snoopyAPI) window.snoopyAPI.focusWindow();
    setTimeout(() => {
      this._positionGuardBubble();
      this.guardInputEl.focus();
    }, 30);
  }

  _closeGuardBubble() {
    if (!this.guardBubbleEl) return;
    this.guardBubbleOpen = false;
    this.guardBubbleEl.classList.remove('active');
    this.guardInputEl.value = '';
    if (this.guardMode && this.pet.state === 'idle') {
      this.pet.policePose = 'patrol';
      this.pet.state = 'guard_patrol';
    }
  }

  _enterGuardMode() {
    this._cancelSpecialState();
    this._closeContextMenu();
    this.guardMode = true;
    this.guardBubbleOpen = false;
    this.guardAttempts = 0;
    this.paused = false;
    this.falling = false;
    this.isDraggingPet = false;
    this.pet.onRoof = false;
    this.pet.jump = null;

    // Snoopy se pone su uniforme oficial de Policía para cuidar la casa!
    this.pet.isPoliceGuard = true;
    this.pet.policePose = 'baton';
    this.pet.policePoseTimer = 0;

    this.doghouse.visible = true;
    this.pet.y = this.taskbarY;
    this.pet.groundY = this.taskbarY;
    this.pet.state = 'guard_patrol';
    this.pet.targetX = Math.max(120, this.doghouse.x - 160);
    this.pet.targetY = this.taskbarY;
    this.pet.speechText = '👮 ¡Oficial Snoopy cuidando la casa!';
    this.pet.speechTimer = 3.6;
    this.sound.playWhistle();

    this.guardBackdropEl.classList.add('active');
    if (this.guardBubbleEl) this.guardBubbleEl.classList.remove('active');

    if (window.snoopyAPI) {
      this.ignoreMouse = false;
      window.snoopyAPI.setGuardLock(true);
    }
  }

  _unlockWithSalute() {
    // Saludo policial 🫡 rápido y elegante antes de desbloquear!
    this.guardBubbleOpen = false;
    if (this.guardBubbleEl) this.guardBubbleEl.classList.remove('active');
    this.guardInputEl.value = '';
    this.pet.state = 'idle';
    this.pet.policePose = 'salute';
    this.pet.policePoseTimer = 1.25;
    this.pet.speechText = '¡Pase usted, jefe! 🫡';
    this.pet.speechTimer = 2.6;
    this._spawnHearts(5);
    this.sound.playHeart();

    setTimeout(() => {
      this._exitGuardMode();
    }, 1150);
  }

  _exitGuardMode() {
    this.guardMode = false;
    this.guardBubbleOpen = false;
    this.pet.isPoliceGuard = false;
    this.pet.policePose = 'patrol';
    this.pet.policePoseTimer = 0;
    this.guardBackdropEl.classList.remove('active');
    if (this.guardBubbleEl) this.guardBubbleEl.classList.remove('active');
    this.guardInputEl.value = '';

    if (window.snoopyAPI) {
      window.snoopyAPI.setGuardLock(false);
    }

    this.triggerAction('happy_dance');
  }

  _triggerRandomThought() {
    if (this.guardMode || this.guardBubbleOpen) return;
    const outfitList = this.thoughtPhrases[this.pet.outfit] || [];
    const useOutfit = outfitList.length > 0 && Math.random() < 0.45;
    const pool = useOutfit ? outfitList : this.thoughtPhrases.general;
    const phrase = pool[Math.floor(Math.random() * pool.length)];
    this.pet.speechStyle = 'thought';
    this.pet.speechText = phrase;
    this.pet.speechMaxTimer = 4.6;
    this.pet.speechTimer = 4.6;
  }

  _spawnSnowflakes(count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        type: 'snow',
        x: this.pet.x + (Math.random() - 0.5) * 90,
        y: this.pet.y - 95 * this.pet.scale - Math.random() * 40,
        vx: (Math.random() - 0.5) * 28,
        vy: 28 + Math.random() * 24,
        size: 11 + Math.random() * 5,
        alpha: 0.95,
        life: 1.7 + Math.random() * 0.6,
        maxLife: 2.3
      });
    }
  }

  _arriveOnRoof(intent) {
    this.pet.onRoof = true;
    this.pet.x = this.doghouse.x;
    this.pet.y = this._getRoofTopY();
    this.pet.groundY = this.pet.y;
    this.pet.vx = 0;
    this.pet.vy = 0;
    this._triggerSquash(1.18, 0.82);

    if (intent === 'aviator') {
      this.pet.state = 'aviator';
      this.pet.stateTimer = 8 + Math.random() * 5;
      this.pet.facing = this.doghouse.x > this.screenW * 0.5 ? -1 : 1;
      this.doghouse.rumble = true;
      this.sound.playAviator();
      this._showToast('¡El As de la Aviación busca al Barón Rojo!');
    } else {
      this.pet.state = 'sleep';
      this.pet.stateTimer = 11 + Math.random() * 8;
      this.doghouse.rumble = false;
    }
  }

  _handleTypingBoxSignal(rect, isLocalNote = false) {
    if (!rect || this.guardMode || this.paused || this.isDraggingPet || this.pet.jump) return;
    const now = performance.now();
    this.typingWatcher.active = true;
    this.typingWatcher.rect = {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom
    };
    this.typingWatcher.lastSeenAt = now;

    // Si ya está mirando con la lupa, actualizar posición suavemente y dar un pequeño pulso curioso!
    if (this.pet.state === 'loupe_watch' || this.pet.state === 'loupe_approach') {
      const spot = this._computeLoupeSpot(this.typingWatcher.rect);
      this.pet.targetX = spot.x;
      this.pet.targetY = spot.y;
      this.pet.loupeFaceDir = spot.facing;
      this.pet.loupePulse = 1;
      if (this.pet.state === 'loupe_watch' && Math.random() < 0.22) {
        this.pet.loupePoseIdx = ((this.pet.loupePoseIdx || 0) + 1) % 4;
      }
      return;
    }

    // Respetar acciones especiales en curso y cooldown (salvo al escribir en nuestra propia nota flotante!)
    const busyStates = ['christmas', 'get_cold', 'screen_peek', 'grab_cursor', 'drag_note', 'eat', 'go_eat', 'dragged'];
    if (busyStates.includes(this.pet.state)) return;
    if (!isLocalNote && now < this.typingWatcher.cooldownUntil) return;

    this._startLoupeInspect(this.typingWatcher.rect, false);
  }

  _computeLoupeSpot(rect) {
    const padX = 64 * this.pet.scale;
    const leftSpace = rect.left;
    const rightSpace = this.screenW - rect.right;
    // Elegir el costado con más espacio libre fuera del recuadro para NO tapar lo que escribes!
    const standLeft = leftSpace >= rightSpace && leftSpace > 95;
    const x = standLeft
      ? Math.max(58, rect.left - padX)
      : Math.min(this.screenW - 58, rect.right + padX);
    const y = Math.max(125, Math.min(this.taskbarY, rect.bottom + 18));
    const facing = standLeft ? 1 : -1;
    return { x, y, facing };
  }

  _startLoupeInspect(rect, manual = false) {
    if (this.pet.onRoof) {
      this._hopOffRoofThen(() => this._startLoupeInspect(rect, manual));
      return;
    }
    this._cancelSpecialState();
    this.falling = false;
    const spot = this._computeLoupeSpot(rect);
    this.pet.state = 'loupe_approach';
    this.pet.targetX = spot.x;
    this.pet.targetY = spot.y;
    this.pet.loupeFaceDir = spot.facing;
    this.pet.loupeManual = Boolean(manual);
    this.pet.loupeElapsed = 0;
    this.pet.loupePoseTimer = 0;
    this.pet.loupePoseIdx = 0;
    this.pet.loupePulse = 0;
    this.pet.stateTimer = manual ? 9.5 : 32;
    this._spawnBang('🔍');
  }

  _cancelSpecialState() {
    this.pet.lastSetCursorX = null;
    this.pet.lastSetCursorY = null;
    this.pet.grabStruggle = 0;
    this.pet.peekZoom = 1;
    this.pet.peekPhase = 0;
    this.doghouse.rumble = false;
    if (this.pet.state === 'drag_note' && this.pet.activeNoteEl) {
      this.pet.activeNoteEl.classList.remove('dragging-in');
      this.pet.activeNoteEl = null;
      this.pet.noteStage = null;
    }
  }

  _triggerPetted() {
    this._cancelSpecialState();
    this.pet.state = 'petted';
    this.pet.stateTimer = 1.9;
    this.pet.vx = 0;
    this.pet.vy = 0;
    this._triggerSquash(1.15, 0.88);
    this._spawnHearts(5);
    this.sound.playHeart();
    if (this.guardMode) {
      this.pet.speechText = '¡Qué rico! Pero dame la contraseña 🐾';
      this.pet.speechTimer = 2.4;
    }
  }

  _releaseCursorSurprised() {
    this._cancelSpecialState();
    this._spawnBang('!?');
    this.sound.playBark();
    this._triggerSquash(0.82, 1.22);
    this.pet.state = 'run';
    this.pet.stateTimer = 2.4;
    const fleeDir = this.pet.x >= this.cursor.x ? 1 : -1;
    this.pet.targetX = Math.max(80, Math.min(this.screenW - 80, this.pet.x + fleeDir * 340));
    this.pet.targetY = this.taskbarY;
  }

  _startBringItem(kind) {
    this.pet.state = 'drag_note';
    this.pet.noteKind = kind;
    this.pet.noteStage = 'go_edge';
    this.pet.noteSide = Math.random() < 0.5 ? -1 : 1;
    this.pet.targetX = this.pet.noteSide === -1 ? -28 : this.screenW + 28;
    this.pet.targetY = Math.max(190, Math.min(this.taskbarY - 30, 190 + Math.random() * (this.taskbarY - 260)));
    this.pet.stateTimer = 14;
  }

  _createFloatingCard(x, y, kind) {
    // Limitar solo las notas aleatorias de Snoopy para nunca borrar notas personalizadas del usuario
    const mischiefNotes = this.notes.filter((n) => !n.isCustom);
    while (mischiefNotes.length >= 3) {
      const oldest = mischiefNotes.shift();
      oldest.el.remove();
      this.notes = this.notes.filter((n) => n !== oldest);
    }

    const el = document.createElement('div');
    if (kind === 'polaroid') {
      const p = this.polaroids[Math.floor(Math.random() * this.polaroids.length)];
      el.className = 'snoopy-polaroid dragging-in';
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      const frameHtml = p.imgSrc
        ? `<img src="${p.imgSrc}" alt="${p.caption}" draggable="false" />`
        : p.svg;
      el.innerHTML = `
        <div class="snoopy-polaroid-top">
          <span>📷 FOTO_SNOOPY.PNG</span>
          <button class="snoopy-note-close" title="Cerrar foto">×</button>
        </div>
        <div class="snoopy-polaroid-frame">${frameHtml}</div>
        <div class="snoopy-polaroid-caption"></div>
      `;
      el.querySelector('.snoopy-polaroid-caption').textContent = p.caption;
      this.sound.playBark();
    } else {
      const msg = this.noteMessages[Math.floor(Math.random() * this.noteMessages.length)];
      el.className = 'snoopy-note dragging-in';
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.innerHTML = `
        <div class="snoopy-note-header">
          <span class="snoopy-note-title">🐾 ${msg.title}</span>
          <button class="snoopy-note-close" title="Cerrar nota">×</button>
        </div>
        <div class="snoopy-note-body"></div>
      `;
      el.querySelector('.snoopy-note-body').textContent = msg.body;
      this.sound.playTypewriter();
    }

    const noteObj = { el };
    this.notes.push(noteObj);

    const closeNote = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.pet.activeNoteEl === el) {
        this.pet.activeNoteEl = null;
        this.pet.noteStage = null;
        this.triggerAction('walk');
      }
      if (this.draggingNote && this.draggingNote.el === el) {
        this.draggingNote = null;
      }
      el.remove();
      this.notes = this.notes.filter((n) => n !== noteObj);
    };

    const closeBtn = el.querySelector('.snoopy-note-close');
    closeBtn.addEventListener('mousedown', closeNote);
    closeBtn.addEventListener('click', closeNote);
    // También permitir cerrar rápido haciendo clic derecho sobre cualquier parte de la nota
    el.addEventListener('contextmenu', closeNote);

    const dragHandle = el.querySelector('.snoopy-note-header, .snoopy-polaroid-top');
    dragHandle.addEventListener('mousedown', (e) => {
      if (e.target.closest('.snoopy-note-close')) return;
      const rect = el.getBoundingClientRect();
      this.draggingNote = { el, offX: e.clientX - rect.left, offY: e.clientY - rect.top };
    });

    this.notesLayer.appendChild(el);
    return el;
  }

  _clearAllNotes() {
    for (const n of this.notes) n.el.remove();
    this.notes = [];
    this._saveCustomNotes();
  }

  _spawnWoodstock() {
    const fromLeft = Math.random() < 0.5;
    this.woodstock.active = true;
    this.woodstock.leaving = false;
    this.woodstock.perched = false;
    this.woodstock.sleeping = false;
    this.woodstock.x = fromLeft ? -30 : this.screenW + 30;
    this.woodstock.y = Math.max(80, this.pet.y - 160);
    this.woodstock.facing = fromLeft ? 1 : -1;
    this.woodstock.timer = 15 + Math.random() * 10;
    this.sound.playWoodstock();
  }

  _triggerSquash(sx, sy) {
    this.pet.squashX = sx;
    this.pet.squashY = sy;
  }

  _spawnHearts(count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        type: 'heart',
        x: this.pet.x + (Math.random() - 0.5) * 44,
        y: this.pet.y - 68 * this.pet.scale - Math.random() * 15,
        vx: (Math.random() - 0.5) * 28,
        vy: -36 - Math.random() * 28,
        size: 7 + Math.random() * 4.5,
        alpha: 1,
        life: 1.2 + Math.random() * 0.6,
        maxLife: 1.8
      });
    }
  }

  _spawnBang(glyph) {
    this.particles.push({
      type: 'bang',
      glyph,
      x: this.pet.x + this.pet.facing * 14 * this.pet.scale,
      y: this.pet.y - 96 * this.pet.scale,
      vx: 0,
      vy: -24,
      size: 20,
      alpha: 1,
      life: 0.75,
      maxLife: 0.75
    });
  }

  _chooseNextState() {
    if (this.guardMode) {
      // Si el usuario tiene el globito de contraseña abierto, Snoopy espera quieto mirándolo
      if (this.guardBubbleOpen) {
        this.pet.state = 'idle';
        this.pet.stateTimer = 2.0;
        return;
      }
      if (this.pet.onRoof) {
        this._hopOffRoofThen(() => {
          this.pet.state = 'guard_patrol';
          this.pet.targetX = Math.max(120, this.doghouse.x - 160);
        });
      } else {
        this.pet.state = 'guard_patrol';
        this.pet.targetX = Math.max(120, this.doghouse.x - 160);
      }
      return;
    }

    if (this.pet.onRoof) {
      // Tras dormir o ser Barón Rojo en el techo, a veces cambia de rol arriba o baja a pasear
      if (this.pet.state === 'sleep' && Math.random() < 0.35) {
        this._arriveOnRoof('aviator');
        return;
      }
      this._hopOffRoofThen(() => this.triggerAction('walk'));
      return;
    }

    if (this.mischiefEnabled && this.mischiefCooldown <= 0) {
      this.mischiefCooldown = this._getNextMischiefDelay();
      const pick = Math.random();
      if (pick < 0.46) {
        this.triggerAction('steal_cursor');
      } else if (pick < 0.74) {
        this.triggerAction('bring_note');
      } else if (pick < 0.92) {
        this.triggerAction('bring_polaroid');
      } else {
        this.triggerAction('chase_cursor');
      }
      return;
    }

    const r = Math.random();
    if (r < 0.30) {
      this.triggerAction('walk');
    } else if (r < 0.46) {
      this.triggerAction('run');
    } else if (r < 0.57) {
      this.triggerAction('chase_cursor');
    } else if (r < 0.68) {
      this.triggerAction('sit_sniff');
    } else if (r < 0.79) {
      this.triggerAction('happy_dance');
    } else if (r < 0.855) {
      this.triggerAction('screen_peek');
    } else if (r < 0.90 && this.doghouse.visible) {
      this.triggerAction(Math.random() < 0.55 ? 'sleep_doghouse' : 'aviator');
    } else if (r < 0.93 && this.pet.outfit === 'classic') {
      this.triggerAction('get_cold');
    } else if (r < 0.96) {
      this.triggerAction(Math.random() < 0.5 ? 'read_book' : 'listen_music');
    } else if (r < 0.98) {
      this.triggerAction('sleep');
    } else {
      this.pet.state = 'idle';
      this.pet.stateTimer = 2.2 + Math.random() * 2.2;
      this.pet.vx = 0;
      this.pet.vy = 0;
    }
  }

  _updatePet(dt, t) {
    const p = this.pet;

    if (this.petCooldown > 0) this.petCooldown -= dt;
    if (this.mischiefCooldown > 0) this.mischiefCooldown -= dt;
    if (p.speechTimer > 0) {
      p.speechTimer -= dt;
      if (p.speechTimer <= 0) {
        p.speechText = '';
        p.speechStyle = 'speech';
      }
    } else if (!this.guardMode && p.state !== 'sleep' && p.state !== 'get_cold' && !this.isDraggingPet) {
      this.thoughtCooldown -= dt;
      if (this.thoughtCooldown <= 0) {
        this.thoughtCooldown = 18 + Math.random() * 18;
        this._triggerRandomThought();
      }
    }
    if (p.policePoseTimer > 0) {
      p.policePoseTimer -= dt;
      if (p.policePoseTimer <= 0) {
        if (this.guardMode) {
          p.policePose = this.guardBubbleOpen ? 'halt' : (Math.random() < 0.5 ? 'baton' : 'patrol');
        } else {
          p.policePose = 'patrol';
        }
      }
    }

    // Parpadeo orgánico
    p.blinkTimer -= dt;
    if (p.blinkTimer <= 0) {
      if (p.isBlinking) {
        p.isBlinking = false;
        p.blinkTimer = 2.4 + Math.random() * 3.8;
      } else {
        p.isBlinking = true;
        p.blinkTimer = 0.13;
      }
    }

    // Mirada hacia el cursor
    const dxCur = (this.cursor.x - p.x) * p.facing;
    const dyCur = this.cursor.y - (p.y - 64 * p.scale);
    p.lookX += (Math.max(-1, Math.min(1, dxCur / 220)) - p.lookX) * Math.min(1, dt * 8);
    p.lookY += (Math.max(-1, Math.min(1, dyCur / 220)) - p.lookY) * Math.min(1, dt * 8);

    // Salto parabólico activo (subiendo o bajando de la casita)
    if (p.jump) {
      p.jump.t += dt;
      const u = Math.min(1, p.jump.t / p.jump.duration);
      const ease = u * (2 - u);
      p.x = p.jump.startX + (p.jump.destX - p.jump.startX) * ease;
      const baseY = p.jump.startY + (p.jump.destY - p.jump.startY) * u;
      p.y = baseY - Math.sin(u * Math.PI) * p.jump.arcHeight;
      p.groundY = this.taskbarY;
      p.state = 'run';
      p.walkPhase += dt * 12;

      if (u >= 1) {
        const done = p.jump.onArrive;
        p.jump = null;
        if (done) done();
      }
    } else if (this.falling) {
      p.vy += 1550 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;

      if (p.x < 48) { p.x = 48; p.vx = Math.abs(p.vx) * 0.5; }
      if (p.x > this.screenW - 48) { p.x = this.screenW - 48; p.vx = -Math.abs(p.vx) * 0.5; }

      // ¿Aterrizó sobre el techo de su casita?
      const roofY = this._getRoofTopY();
      if (
        this.doghouse.visible &&
        p.vy > 0 &&
        Math.abs(p.x - this.doghouse.x) <= 46 * this.doghouse.scale &&
        p.y >= roofY &&
        p.y <= roofY + 24
      ) {
        this.falling = false;
        this.sound.playLand();
        this._arriveOnRoof(Math.random() < 0.5 ? 'sleep' : 'aviator');
      } else if (p.y >= this.taskbarY) {
        p.y = this.taskbarY;
        p.groundY = this.taskbarY;
        p.vy = 0;
        p.vx = 0;
        this.falling = false;
        this._triggerSquash(1.24, 0.76);
        this.sound.playLand();
        for (let i = 0; i < 4; i++) {
          this.particles.push({
            type: 'dust',
            x: p.x + (Math.random() - 0.5) * 32,
            y: p.y - 4,
            vx: (Math.random() - 0.5) * 65,
            vy: -15 - Math.random() * 20,
            size: 5 + Math.random() * 4,
            alpha: 0.7,
            life: 0.45,
            maxLife: 0.45
          });
        }
      }
    } else if (!this.isDraggingPet) {
      p.stateTimer -= dt;

      if (p.state === 'guard_patrol') {
        // Si está sonando el silbato se detiene brevemente antes de seguir patrullando
        if (p.policePose === 'whistle' && p.policePoseTimer > 0) {
          p.vx = 0;
          p.vy = 0;
        } else {
          // Patrulla atenta ida y vuelta vigilando frente a la casita roja (alternando con/sin porra!)
          const minX = Math.max(90, Math.min(this.screenW * 0.28, this.doghouse.x - 320));
          const maxX = Math.min(this.screenW - 90, Math.max(this.screenW * 0.72, this.doghouse.x + 80));
          const dx = p.targetX - p.x;
          if (Math.abs(dx) < 16) {
            p.targetX = Math.abs(p.targetX - minX) < 30 ? maxX : minX;
            if (p.policePoseTimer <= 0) {
              p.policePose = p.policePose === 'baton' ? 'patrol' : 'baton';
            }
            if (p.speechTimer <= 0 && Math.random() < 0.35) {
              p.speechText = '👮 Todo en orden...';
              p.speechTimer = 2.4;
            }
          } else {
            const dir = dx > 0 ? 1 : -1;
            const spd = p.policePose === 'angry' ? 165 : 96;
            p.vx += (dir * spd - p.vx) * Math.min(1, dt * 8);
            p.vy = 0;
            p.x += p.vx * dt;
            p.y = this.taskbarY;
            p.groundY = this.taskbarY;
            p.facing = dir;
            p.walkPhase += dt * (p.policePose === 'angry' ? 11.5 : 7.2);
          }
        }
      } else if (p.state === 'walk' || p.state === 'run') {
        const desiredSpeed = p.state === 'run' ? 235 : 88;
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 14 || p.stateTimer <= 0) {
          this._chooseNextState();
        } else {
          p.vx += ((dx / dist) * desiredSpeed - p.vx) * Math.min(1, dt * 8);
          p.vy += ((dy / dist) * desiredSpeed - p.vy) * Math.min(1, dt * 8);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.groundY = p.y;
          if (Math.abs(p.vx) > 6) p.facing = p.vx > 0 ? 1 : -1;
          p.walkPhase += dt * (p.state === 'run' ? 14 : 6.6);
        }
      } else if (p.state === 'go_roof') {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 18 || p.stateTimer <= 0) {
          const intent = p.roofIntent || 'sleep';
          this._startJumpTo(this.doghouse.x, this._getRoofTopY(), () => this._arriveOnRoof(intent));
        } else {
          const spd = 190;
          p.vx += ((dx / dist) * spd - p.vx) * Math.min(1, dt * 8);
          p.vy += ((dy / dist) * spd - p.vy) * Math.min(1, dt * 8);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.groundY = p.y;
          if (Math.abs(p.vx) > 6) p.facing = p.vx > 0 ? 1 : -1;
          p.walkPhase += dt * 12;
        }
      } else if (p.state === 'go_eat') {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 16 || p.stateTimer <= 0) {
          p.state = 'eat';
          p.stateTimer = 3.6;
          p.facing = 1;
          p.vx = 0;
          p.vy = 0;
          this.eatSoundCooldown = 0;
        } else {
          const spd = 250;
          p.vx += ((dx / dist) * spd - p.vx) * Math.min(1, dt * 9);
          p.vy += ((dy / dist) * spd - p.vy) * Math.min(1, dt * 9);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.groundY = p.y;
          if (Math.abs(p.vx) > 6) p.facing = p.vx > 0 ? 1 : -1;
          p.walkPhase += dt * 15;
        }
      } else if (p.state === 'eat') {
        this.foodBowl.amount = Math.max(0, p.stateTimer / 3.6);
        this.eatSoundCooldown -= dt;
        if (this.eatSoundCooldown <= 0) {
          this.eatSoundCooldown = 0.65;
          this.sound.playEat();
          for (let i = 0; i < 3; i++) {
            this.particles.push({
              type: 'crumb',
              x: this.foodBowl.x + (Math.random() - 0.5) * 16,
              y: this.foodBowl.y - 16,
              vx: (Math.random() - 0.5) * 55,
              vy: -35 - Math.random() * 30,
              size: 2.2 + Math.random() * 1.5,
              alpha: 1,
              life: 0.45,
              maxLife: 0.45
            });
          }
        }
        if (p.stateTimer <= 0) {
          this.foodBowl.visible = false;
          this._spawnHearts(4);
          this.triggerAction('happy_dance');
        }
      } else if (p.state === 'chase_cursor') {
        const targetX = this.cursor.x - (this.cursor.x > p.x ? 75 : -75);
        const targetY = Math.max(120, Math.min(this.taskbarY, this.cursor.y + 35));
        const dx = targetX - p.x;
        const dy = targetY - p.y;
        const dist = Math.hypot(dx, dy);

        if (p.stateTimer <= 0) {
          this._chooseNextState();
        } else if (dist > 22) {
          const spd = Math.min(255, 100 + dist * 0.9);
          p.vx += ((dx / dist) * spd - p.vx) * Math.min(1, dt * 8);
          p.vy += ((dy / dist) * spd - p.vy) * Math.min(1, dt * 8);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.groundY = p.y;
          p.facing = this.cursor.x >= p.x ? 1 : -1;
          p.walkPhase += dt * 13;
        } else {
          p.vx *= 0.8;
          p.vy *= 0.8;
          p.facing = this.cursor.x >= p.x ? 1 : -1;
        }
      } else if (p.state === 'stalk') {
        const snoutOffsetX = p.facing * 32 * p.scale;
        const snoutOffsetY = -63 * p.scale;
        const targetX = this.cursor.x - snoutOffsetX;
        const targetY = Math.max(100, Math.min(this.taskbarY, this.cursor.y - snoutOffsetY));
        const dx = targetX - p.x;
        const dy = targetY - p.y;
        const dist = Math.hypot(dx, dy);

        if (p.stateTimer <= 0) {
          this._chooseNextState();
        } else if (dist < 26) {
          p.state = 'grab_cursor';
          p.stateTimer = 1.9 + Math.random() * 1.3;
          p.grabStruggle = 0;
          const pullDirX = p.x > this.screenW * 0.5 ? -1 : 1;
          p.targetX = Math.max(90, Math.min(this.screenW - 90, p.x + pullDirX * (260 + Math.random() * 260)));
          p.targetY = Math.max(150, Math.min(this.taskbarY, p.y + (Math.random() - 0.5) * 260));
          this._triggerSquash(1.14, 0.88);
          this._spawnBang('!');
          this.sound.playBark();
        } else {
          const stalkSpeed = dist < 170 ? 290 : 145;
          p.vx += ((dx / dist) * stalkSpeed - p.vx) * Math.min(1, dt * 10);
          p.vy += ((dy / dist) * stalkSpeed - p.vy) * Math.min(1, dt * 10);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.groundY = p.y;
          if (Math.abs(dx) > 4) p.facing = dx > 0 ? 1 : -1;
          p.walkPhase += dt * (dist < 170 ? 15 : 8);
        }
      } else if (p.state === 'grab_cursor') {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 25 || p.stateTimer <= 0 || !this.mischiefEnabled) {
          this._cancelSpecialState();
          this.triggerAction('happy_dance');
        } else {
          const pullSpeed = 240;
          p.vx += ((dx / dist) * pullSpeed - p.vx) * Math.min(1, dt * 9);
          p.vy += ((dy / dist) * pullSpeed - p.vy) * Math.min(1, dt * 9);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.groundY = p.y;
          p.facing = dx > 0 ? -1 : 1;
          p.walkPhase += dt * 15;

          const snoutX = Math.max(10, Math.min(this.screenW - 10, p.x + p.facing * 35 * p.scale));
          const snoutY = Math.max(10, Math.min(this.screenH - 10, p.y - 63 * p.scale));
          p.lastSetCursorX = snoutX;
          p.lastSetCursorY = snoutY;
          if (window.snoopyAPI) window.snoopyAPI.moveCursor(snoutX, snoutY);
        }
      } else if (p.state === 'drag_note') {
        if (p.noteStage === 'go_edge') {
          const dx = p.targetX - p.x;
          const dy = p.targetY - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 22) {
            const noteX = p.noteSide === -1 ? -220 : this.screenW + 10;
            const noteY = Math.max(60, p.y - 125);
            if (p.noteKind === 'custom' && p.pendingCustomNote) {
              const payload = p.pendingCustomNote;
              p.pendingCustomNote = null;
              p.activeNoteEl = this._createCustomFloatingNote(
                { ...payload, x: noteX, y: noteY },
                { draggingIn: true }
              );
              this.sound.playTypewriter();
            } else {
              p.activeNoteEl = this._createFloatingCard(noteX, noteY, p.noteKind || 'note');
            }
            p.noteStage = 'pull_in';
            p.targetX =
              p.noteSide === -1
                ? 250 + Math.random() * 200
                : this.screenW - 250 - Math.random() * 200;
          } else {
            const spd = 220;
            p.vx = (dx / dist) * spd;
            p.vy = (dy / dist) * spd;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.groundY = p.y;
            p.facing = dx > 0 ? 1 : -1;
            p.walkPhase += dt * 13;
          }
        } else if (p.noteStage === 'pull_in') {
          const dx = p.targetX - p.x;
          const dist = Math.abs(dx);
          if (dist < 18 || p.stateTimer <= 0 || !p.activeNoteEl) {
            if (p.activeNoteEl) p.activeNoteEl.classList.remove('dragging-in');
            p.activeNoteEl = null;
            p.noteStage = null;
            this._saveCustomNotes();
            this.triggerAction('happy_dance');
          } else {
            const dir = dx > 0 ? 1 : -1;
            p.vx = dir * 125;
            p.vy = 0;
            p.x += p.vx * dt;
            p.groundY = p.y;
            p.facing = p.noteSide === -1 ? -1 : 1;
            p.walkPhase += dt * 9;

            const cardW = p.noteKind === 'polaroid' ? 212 : 242;
            const snoutX = p.x + p.facing * 32 * p.scale;
            const noteLeft = p.noteSide === -1 ? snoutX - cardW + 6 : snoutX - 6;
            const noteTop = Math.max(40, p.y - 105);
            p.activeNoteEl.style.left = `${noteLeft}px`;
            p.activeNoteEl.style.top = `${noteTop}px`;
          }
        }
      } else if (p.state === 'petted') {
        if (p.stateTimer <= 0) this.triggerAction('happy_dance');
      } else if (p.state === 'get_cold') {
        p.vx = 0;
        p.vy = 0;
        p.coldElapsed += dt;
        // Sonidos suaves y efectos en cada cambio de cuadro de la secuencia
        if (p.coldElapsed >= 1.65 && p.coldStepTriggered < 2) {
          p.coldStepTriggered = 2;
          this._triggerSquash(1.08, 0.93);
        } else if (p.coldElapsed >= 3.0 && p.coldStepTriggered < 3) {
          p.coldStepTriggered = 3;
          this._triggerSquash(1.1, 0.92);
        } else if (p.coldElapsed >= 4.25 && p.coldStepTriggered < 4) {
          p.coldStepTriggered = 4;
          this._triggerSquash(0.92, 1.1);
          this.sound.playHeart();
        }
        if (p.stateTimer <= 0) {
          // Termina de ponerse la chaqueta + gorrito -> pasa al outfit puffer y sale caminando!
          p.outfit = 'puffer';
          if (window.snoopyAPI) window.snoopyAPI.syncState({ outfit: 'puffer' });
          this._triggerSquash(1.14, 0.88);
          this.sound.playBark();
          this.triggerAction('walk');
        }
      } else if (p.state === 'christmas') {
        p.vx = 0;
        p.vy = 0;
        p.christmasElapsed += dt;

        // 0..5.6s: cuadros 1..8 (0.7s cada uno poniéndose abrigo, barba, botas y gorro)
        // 5.6..10.6s: cuadros 9..12 sonando la campana dorada alegremente!
        const ringSeq = [9, 10, 11, 12, 11, 10, 11, 12, 11, 10, 11, 12, 11];
        let stepIdx;
        if (p.christmasElapsed < 5.6) {
          stepIdx = Math.min(7, Math.floor(p.christmasElapsed / 0.7));
          p.christmasFrame = stepIdx + 1;
        } else {
          const ringStep = Math.floor((p.christmasElapsed - 5.6) / 0.38);
          stepIdx = 8 + ringStep;
          p.christmasFrame = ringSeq[ringStep % ringSeq.length];
        }

        if (stepIdx !== p.christmasStepIdx) {
          p.christmasStepIdx = stepIdx;
          if (p.christmasFrame === 7) {
            this._triggerSquash(0.92, 1.1);
            this.sound.playHeart();
          } else if (p.christmasFrame === 9) {
            p.speechStyle = 'thought';
            p.speechText = '¡JO, JO, JO!\n¡FELIZ NAVIDAD! 🔔';
            p.speechMaxTimer = 4.6;
            p.speechTimer = 4.6;
            this.sound.playBell(true);
            this._spawnSnowflakes(5);
          } else if (p.christmasFrame === 11 || p.christmasFrame === 12) {
            this.sound.playBell(p.christmasFrame === 11);
            this._triggerSquash(1.06, 0.95);
            // Notas doradas/rojas de campana navideña
            this.particles.push({
              type: 'note',
              glyph: p.christmasFrame === 11 ? '♪' : '♫',
              color: p.christmasFrame === 11 ? '#d97706' : '#dc2626',
              x: p.x + p.facing * 36 * p.scale,
              y: p.y - 78 * p.scale,
              vx: p.facing * (18 + Math.random() * 18),
              vy: -32 - Math.random() * 18,
              size: 16,
              alpha: 1,
              life: 1.2,
              maxLife: 1.2
            });
          }
        }

        if (p.stateTimer <= 0) {
          p.outfit = 'santa';
          if (window.snoopyAPI) window.snoopyAPI.syncState({ outfit: 'santa' });
          this._syncPanelUI();
          this._triggerSquash(1.12, 0.9);
          this.triggerAction('walk');
        }
      } else if (p.state === 'loupe_approach') {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        const now = performance.now();
        const typingTimedOut = !p.loupeManual && now - this.typingWatcher.lastSeenAt > 3600;

        if (typingTimedOut || p.stateTimer <= 0) {
          this.typingWatcher.cooldownUntil = now + 12000;
          this._chooseNextState();
        } else if (dist < 18) {
          p.state = 'loupe_watch';
          p.vx = 0;
          p.vy = 0;
          p.facing = p.loupeFaceDir || 1;
          p.loupeElapsed = 0;
          p.loupePoseTimer = 1.2;
          p.loupePoseIdx = 0;
          p.stateTimer = p.loupeManual ? 6.8 : 30;
          this._triggerSquash(1.08, 0.94);
          const inspectPhrases = [
            'HMM... INTERESANTE 🔍',
            'A VER QUÉ\nESCRIBES... 🔍',
            '¡QUÉ BUENA\nREDACCIÓN! 👀',
            'INSPECCIONANDO\nCADA LETRA 🔍',
            'SIGUE ESCRIBIENDO,\nYO SOLO MIRO 🐾'
          ];
          p.speechStyle = 'thought';
          p.speechText = inspectPhrases[Math.floor(Math.random() * inspectPhrases.length)];
          p.speechMaxTimer = 3.8;
          p.speechTimer = 3.8;
        } else {
          const spd = 215;
          p.vx += ((dx / dist) * spd - p.vx) * Math.min(1, dt * 9);
          p.vy += ((dy / dist) * spd - p.vy) * Math.min(1, dt * 9);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.groundY = p.y;
          if (Math.abs(dx) > 4) p.facing = dx > 0 ? 1 : -1;
          p.walkPhase += dt * 11;
        }
      } else if (p.state === 'loupe_watch') {
        p.vx *= 0.8;
        p.vy *= 0.8;
        p.loupeElapsed = (p.loupeElapsed || 0) + dt;
        p.loupePulse = Math.max(0, (p.loupePulse || 0) - dt * 3.5);
        p.loupePoseTimer = (p.loupePoseTimer || 0) - dt;
        if (p.loupePoseTimer <= 0) {
          p.loupePoseTimer = 1.15 + Math.random() * 0.9;
          p.loupePoseIdx = ((p.loupePoseIdx || 0) + 1) % 4;
        }
        // Reajustar suavemente si el cuadro de texto se movió o si el usuario bajó de línea
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        if (Math.hypot(dx, dy) > 28) {
          p.x += dx * Math.min(1, dt * 3.2);
          p.y += dy * Math.min(1, dt * 3.2);
          p.groundY = p.y;
        }
        p.facing = p.loupeFaceDir || p.facing;

        const now = performance.now();
        const stoppedTyping = !p.loupeManual && now - this.typingWatcher.lastSeenAt > 3200;
        if (stoppedTyping || p.stateTimer <= 0) {
          this.typingWatcher.cooldownUntil = now + 14000;
          this._triggerSquash(0.92, 1.08);
          this._chooseNextState();
        }
      } else if (p.state === 'screen_peek') {
        p.vx = 0;
        p.vy = 0;
        p.peekElapsed = (p.peekElapsed || 0) + dt;
        const el = p.peekElapsed;
        const liftMax = Math.min(135, this.screenH * 0.14);

        if (el < 1.35) {
          // Fase 1: Se queda completamente quieto observando con curiosidad
          p.peekPhase = 1;
          p.peekZoom = 1;
        } else if (el < 3.45) {
          // Fase 2: Se comienza a acercar caminando directo hacia la pantalla!
          p.peekPhase = 2;
          const u = (el - 1.35) / 2.1;
          const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          p.peekZoom = 1 + e * 1.35; // Crece suavemente de 1x a 2.35x
          p.walkPhase += dt * (7.5 + e * 4.5);
          p.x = (p.peekStartX ?? p.x) + ((p.peekTargetX ?? p.x) - (p.peekStartX ?? p.x)) * e;
          p.y = (p.peekStartY ?? this.taskbarY) - e * liftMax;
          p.groundY = this.taskbarY;
        } else if (el < 8.8) {
          // Fase 3: ¡Pegado aplastando el cachete y patitas contra la pantalla!
          if (p.peekPhase < 3) {
            p.peekPhase = 3;
            p.peekZoom = 2.35;
            p.y = (p.peekStartY ?? this.taskbarY) - liftMax;
            this._triggerSquash(1.18, 0.85);
            this.sound.playLand();
            const peekLines = [
              '¿QUÉ ESTÁS\nVIENDO? 👀',
              'HOLA...\n¿ME VES? 🐾',
              'ESTÁ FRÍO\nESTE VIDRIO...',
              '¿YA TERMINASTE\nDE TRABAJAR?'
            ];
            p.speechStyle = 'thought';
            p.speechText = peekLines[Math.floor(Math.random() * peekLines.length)];
            p.speechMaxTimer = 4.6;
            p.speechTimer = 4.6;
          }
          p.peekZoom = 2.35;
        } else {
          // Fase 4: Se despega del cristal y vuelve caminando hacia atrás
          if (p.peekPhase < 4) {
            p.peekPhase = 4;
            this._triggerSquash(0.9, 1.12);
          }
          const u = Math.min(1, (el - 8.8) / 1.4);
          const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          p.peekZoom = 2.35 - e * 1.35;
          p.walkPhase += dt * 8.0;
          p.y = (p.peekStartY ?? this.taskbarY) - (1 - e) * liftMax;
          p.groundY = this.taskbarY;
        }

        if (p.stateTimer <= 0) {
          p.peekZoom = 1;
          p.peekPhase = 0;
          p.y = this.taskbarY;
          p.groundY = this.taskbarY;
          this._chooseNextState();
        }
      } else if (p.state === 'happy_dance') {
        p.vx *= 0.85;
        p.vy *= 0.85;
        p.danceElapsed = (p.danceElapsed || 0) + dt;

        // Notas musicales flotando al compás durante toda la coreografía de 8.5s
        const beatIdx = Math.floor(p.danceElapsed / 0.72);
        if (beatIdx !== p.danceBeatIdx) {
          p.danceBeatIdx = beatIdx;
          const glyphs = ['♪', '♫', '♬'];
          const colors = ['#2563eb', '#e11d48', '#d97706', '#7c3aed'];
          this.particles.push({
            type: 'note',
            glyph: glyphs[beatIdx % glyphs.length],
            color: colors[beatIdx % colors.length],
            x: p.x + (Math.random() - 0.5) * 44 * p.scale,
            y: p.y - (86 + Math.random() * 18) * p.scale,
            vx: (Math.random() - 0.5) * 28,
            vy: -32 - Math.random() * 18,
            size: 16 + Math.random() * 4,
            alpha: 1,
            life: 1.35,
            maxLife: 1.35
          });
        }

        // Segunda vuelta de melodía suave a mitad del baile
        if (!p.danceSecondJingle && p.danceElapsed >= 4.25) {
          p.danceSecondJingle = true;
          this.sound.playHappyDance();
        }

        if (p.stateTimer <= 0) {
          if (this.guardMode) {
            p.state = 'guard_patrol';
            p.stateTimer = 9999;
          } else {
            this._chooseNextState();
          }
        }
      } else {
        // idle, sit_sniff, sleep, aviator
        p.vx *= 0.85;
        p.vy *= 0.85;
        if (p.stateTimer <= 0) this._chooseNextState();
      }
    }

    p.speed = Math.hypot(p.vx, p.vy);

    if (p.state !== 'drag_note' && !p.jump) {
      p.x = Math.max(45, Math.min(this.screenW - 45, p.x));
      if (!p.onRoof) {
        p.y = Math.max(100, Math.min(this.taskbarY, p.y));
      }
    }

    // Resortes de oreja y squash & stretch
    const targetEar =
      p.state === 'run' || p.state === 'grab_cursor' || p.state === 'chase_cursor'
        ? 0.56 + Math.sin(p.walkPhase) * 0.2
        : p.state === 'dragged'
          ? Math.max(-0.5, Math.min(0.95, 0.25 + Math.abs(p.vx) * 0.0015))
          : 0.08 + Math.min(0.35, p.speed * 0.0012);
    p.earVel += ((targetEar - p.earAngle) * 110 - p.earVel * 9.5) * dt;
    p.earAngle += p.earVel * dt;

    p.squashVelX += ((1 - p.squashX) * 180 - p.squashVelX * 14) * dt;
    p.squashVelY += ((1 - p.squashY) * 180 - p.squashVelY * 14) * dt;
    p.squashX += p.squashVelX * dt;
    p.squashY += p.squashVelY * dt;

    // Huellitas temporales
    this.pawCooldown -= dt;
    if (
      (p.state === 'run' || p.state === 'grab_cursor' || p.state === 'chase_cursor') &&
      this.pawCooldown <= 0 &&
      !this.falling &&
      !p.jump &&
      !p.onRoof
    ) {
      this.pawCooldown = 0.22;
      this.pawPrints.push({
        x: p.x + (Math.random() - 0.5) * 10,
        y: p.y - 2,
        angle: Math.atan2(p.vy, p.vx) + Math.PI * 0.5,
        alpha: 1,
        life: 6.0,
        maxLife: 6.0
      });
      if (this.pawPrints.length > 26) this.pawPrints.shift();
    }

    // Partículas por estado
    this.particleCooldown -= dt;
    if (this.particleCooldown <= 0) {
      if ((p.state === 'get_cold' && p.coldElapsed < 1.8) || p.state === 'christmas') {
        this.particleCooldown = p.state === 'christmas' ? 0.42 : 0.28;
        this._spawnSnowflakes(1);
      } else if (p.state === 'sleep') {
        this.particleCooldown = 1.15;
        this.particles.push({
          type: 'zzz',
          x: p.x - p.facing * 12 * p.scale,
          y: p.y - 52 * p.scale,
          vx: 10 + Math.random() * 8,
          vy: -24 - Math.random() * 8,
          size: 13 + Math.random() * 4,
          alpha: 0.95,
          life: 2.2,
          maxLife: 2.2
        });
      } else if (p.state === 'aviator') {
        // Nubecitas de viento pasando detrás de la casita del Barón Rojo
        this.particleCooldown = 0.35;
        this.particles.push({
          type: 'cloud',
          x: p.x - p.facing * 35 * p.scale,
          y: p.y - 25 - Math.random() * 55,
          vx: -p.facing * (95 + Math.random() * 50),
          vy: (Math.random() - 0.5) * 10,
          size: 7 + Math.random() * 5,
          alpha: 0.85,
          life: 1.1,
          maxLife: 1.1
        });
      } else if (p.state === 'happy_dance' || p.state === 'listen_music') {
        this.particleCooldown = p.state === 'listen_music' ? 0.55 : 0.34;
        const glyphs = ['♪', '♫', '♬'];
        const colors = ['#2563eb', '#e11d48', '#d97706', '#059669'];
        this.particles.push({
          type: 'note',
          glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
          color: colors[Math.floor(Math.random() * colors.length)],
          x: p.x + (Math.random() - 0.5) * 56 * p.scale,
          y: p.y - 72 * p.scale,
          vx: (Math.random() - 0.5) * 34,
          vy: -38 - Math.random() * 20,
          size: 15 + Math.random() * 5,
          alpha: 1,
          life: 1.3,
          maxLife: 1.3
        });
      } else if (p.state === 'run' || p.state === 'grab_cursor' || p.state === 'chase_cursor') {
        this.particleCooldown = 0.16;
        this.particles.push({
          type: 'dust',
          x: p.x - p.facing * 20 * p.scale,
          y: p.y - 6 - Math.random() * 14,
          vx: -p.facing * (35 + Math.random() * 25),
          vy: -10 - Math.random() * 14,
          size: 5 + Math.random() * 4,
          alpha: 0.65,
          life: 0.45,
          maxLife: 0.45
        });
      }
    }
  }

  _updateWoodstock(dt, t) {
    const ws = this.woodstock;
    if (!ws.active) {
      this.woodstockCooldown -= dt;
      if (this.woodstockCooldown <= 0) {
        this.woodstockCooldown = 42 + Math.random() * 38;
        this._spawnWoodstock();
      }
      return;
    }

    ws.timer -= dt;
    if (ws.timer <= 0) ws.leaving = true;

    if (ws.leaving) {
      ws.perched = false;
      ws.sleeping = false;
      ws.vx += (ws.facing * 220 - ws.vx) * dt * 3;
      ws.vy += (-90 - ws.vy) * dt * 3;
      ws.x += ws.vx * dt;
      ws.y += ws.vy * dt;
      if (ws.x < -60 || ws.x > this.screenW + 60 || ws.y < -60) ws.active = false;
      return;
    }

    if (this.pet.state === 'sleep') {
      const perchX = this.pet.x + this.pet.facing * 12 * this.pet.scale;
      const perchY = this.pet.y - 29 * this.pet.scale + Math.sin(t * 2.1) * 1.8;
      if (Math.hypot(perchX - ws.x, perchY - ws.y) < 10) {
        ws.perched = true;
        ws.sleeping = true;
        ws.x = perchX;
        ws.y = perchY;
      } else {
        ws.perched = false;
        ws.sleeping = false;
        ws.x += (perchX - ws.x) * Math.min(1, dt * 4);
        ws.y += (perchY - ws.y) * Math.min(1, dt * 4);
        ws.facing = perchX > ws.x ? 1 : -1;
      }
    } else {
      ws.perched = false;
      ws.sleeping = false;
      const goalX = this.pet.x - this.pet.facing * 52 * this.pet.scale + Math.sin(t * 2.3) * 18;
      const goalY = this.pet.y - 84 * this.pet.scale + Math.cos(t * 3.1) * 14;
      ws.vx += ((goalX - ws.x) * 3.8 - ws.vx) * Math.min(1, dt * 5);
      ws.vy += ((goalY - ws.y) * 3.8 - ws.vy) * Math.min(1, dt * 5);
      ws.x += ws.vx * dt;
      ws.y += ws.vy * dt;
      if (Math.abs(ws.vx) > 8) ws.facing = ws.vx > 0 ? 1 : -1;
    }
  }

  _updateEffects(dt) {
    for (let i = this.pawPrints.length - 1; i >= 0; i--) {
      const pw = this.pawPrints[i];
      pw.life -= dt;
      pw.alpha = Math.max(0, pw.life / pw.maxLife);
      if (pw.life <= 0) this.pawPrints.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.type === 'crumb') pt.vy += 180 * dt;
      if (pt.type === 'zzz') pt.x += Math.sin(pt.life * 5) * 10 * dt;
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  _loop(now) {
    const dt = Math.min((now - this._lastFrame) / 1000, 0.05);
    this._lastFrame = now;
    const t = now / 1000;

    if (!this.paused) {
      this._updatePet(dt, t);
      this._updateWoodstock(dt, t);
      this._updateEffects(dt);
    }
    if (this.guardBubbleOpen) {
      this._positionGuardBubble();
    }

    this.renderer.clear();
    this.renderer.drawPawPrints(this.pawPrints, this.pet.style);
    this.renderer.drawDoghouse(this.doghouse, t, this.pet.style);
    this.renderer.drawFoodBowl(this.foodBowl, this.pet.style);
    this.renderer.drawSnoopy(this.pet, t);
    this.renderer.drawWoodstock(this.woodstock, t, this.pet.style);
    this.renderer.drawParticles(this.particles, this.pet.style);

    requestAnimationFrame((ts) => this._loop(ts));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('pet-canvas');
  const notesLayer = document.getElementById('notes-layer');
  const contextMenu = document.getElementById('context-menu');
  const toast = document.getElementById('toast');
  window.snoopyEngine = new SnoopyPetEngine(canvas, notesLayer, contextMenu, toast);
});
