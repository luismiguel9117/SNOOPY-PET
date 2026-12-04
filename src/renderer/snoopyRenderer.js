/**
 * Motor de animación CUT-OUT RIG 60fps usando las PIEZAS REALES recortadas de Snoopy:
 *  - src/assets/rig/head_neutral.png, head_smile.png, head_happy.png
 *  - src/assets/rig/torso_walk.png, torso_run.png
 *  - src/assets/rig/foot.png (pie real duplicado izquierda/derecha alternando en ciclo real 60fps!)
 *  - src/assets/rig/joe_cool.png (atuendo opcional Joe Cool real)
 *
 * Conserva el 100% del trazo auténtico de Snoopy en TODOS los estados (caminar, correr,
 * acechar, robar cursor, Happy Dance, dormir boca arriba y Barón Rojo), con paso alternado fluido.
 */
class SnoopyRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resize(window.innerWidth, window.innerHeight);

    this.parts = {};
    this.partsLoaded = false;
    this._loadRigParts();
  }

  _loadRigParts() {
    const files = {
      headNeutral: '../assets/rig/head_neutral.png',
      headSmile: '../assets/rig/head_smile.png',
      headHappy: '../assets/rig/head_happy.png',
      torsoWalk: '../assets/rig/torso_walk.png',
      torsoRun: '../assets/rig/torso_run.png',
      foot: '../assets/rig/foot.png',
      joeCool: '../assets/rig/joe_cool.png',
      doghouse: '../assets/rig/doghouse_real.png',
      aviator: '../assets/rig/snoopy_aviator_real.png',
      sleep: '../assets/rig/snoopy_sleep_real.png',
      cold1: '../assets/rig/cold_1_shiver.png',
      cold2: '../assets/rig/cold_2_box.png',
      cold3: '../assets/rig/cold_3_jacket.png',
      cold4: '../assets/rig/cold_4_beanie.png',
      pufferBody: '../assets/rig/puffer_body.png',
      policePatrolBody: '../assets/rig/police_patrol_body.png',
      policeBatonBody: '../assets/rig/police_baton_body.png',
      policeAngryBody: '../assets/rig/police_angry_body.png',
      policeWhistle: '../assets/rig/police_2_whistle.png',
      policeHalt: '../assets/rig/police_4_halt.png',
      policeSalute: '../assets/rig/police_5_salute.png',
      dino: '../assets/rig/snoopy_dino.png',
      hug: '../assets/rig/snoopy_hug.png',
      reading: '../assets/rig/snoopy_reading.png',
      music: '../assets/rig/snoopy_music.png',
      xmas01: '../assets/rig/christmas/xmas_01.png',
      xmas02: '../assets/rig/christmas/xmas_02.png',
      xmas03: '../assets/rig/christmas/xmas_03.png',
      xmas04: '../assets/rig/christmas/xmas_04.png',
      xmas05: '../assets/rig/christmas/xmas_05.png',
      xmas06: '../assets/rig/christmas/xmas_06.png',
      xmas07: '../assets/rig/christmas/xmas_07.png',
      xmas08: '../assets/rig/christmas/xmas_08.png',
      xmas09: '../assets/rig/christmas/xmas_09.png',
      xmas10: '../assets/rig/christmas/xmas_10.png',
      xmas11: '../assets/rig/christmas/xmas_11.png',
      xmas12: '../assets/rig/christmas/xmas_12.png',
      santaBody1: '../assets/rig/christmas/santa_body_1.png',
      santaBody2: '../assets/rig/christmas/santa_body_2.png',
      santaBoot: '../assets/rig/christmas/santa_boot.png',
      danceSheet: '../assets/rig/dance_sheet.png',
      glassPress: '../assets/rig/snoopy_glass_press.png',
      loupe1: '../assets/rig/loupe/loupe_1.png',
      loupe2: '../assets/rig/loupe/loupe_2.png',
      loupe3: '../assets/rig/loupe/loupe_3.png',
      loupe4: '../assets/rig/loupe/loupe_4.png',
      loupe5: '../assets/rig/loupe/loupe_5.png',
      loupe6: '../assets/rig/loupe/loupe_6.png',
      loupe7: '../assets/rig/loupe/loupe_7.png'
    };

    let remaining = Object.keys(files).length;
    for (const [key, src] of Object.entries(files)) {
      const img = new Image();
      img.onload = () => {
        remaining--;
        if (remaining <= 0) this.partsLoaded = true;
      };
      img.src = src;
      this.parts[key] = img;
    }
  }

  resize(w, h) {
    this.width = w;
    this.height = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  clear() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  /**
   * Casita roja REAL de Peanuts recortada de la imagen oficial del usuario.
   * Su techo superior queda exactamente en `house.y - 118 * house.scale`.
   */
  drawDoghouse(house, t) {
    if (!house || !house.visible || !this.partsLoaded || !this.parts.doghouse) return;
    const ctx = this.ctx;
    const rumbling = house.rumble ? Math.sin(t * 42) * 1.4 : 0;

    ctx.save();
    ctx.translate(house.x, house.y + rumbling);
    ctx.scale(house.scale, house.scale);

    // Sombra base suave sobre la barra de tareas
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, -1, 56, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Casita roja real (220x200 escalada limpia a 134x122)
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const dw = 134, dh = 122;
    ctx.drawImage(this.parts.doghouse, -dw * 0.5, -dh + 2, dw, dh);

    ctx.restore();
  }

  /**
   * Plato rojo de comida de Snoopy.
   */
  drawFoodBowl(bowl, style) {
    if (!bowl || !bowl.visible) return;
    const ctx = this.ctx;
    const isIllustrated = style === 'illustrated';
    const ink = '#151313';

    ctx.save();
    ctx.translate(bowl.x, bowl.y);
    ctx.scale(bowl.scale, bowl.scale);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, -1, 24, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (bowl.amount > 0.05) {
      const kibbleCount = Math.ceil(bowl.amount * 7);
      const offsets = [
        [-10, -14], [-4, -17], [3, -16], [10, -14], [-7, -19], [0, -20], [7, -18]
      ];
      for (let i = 0; i < kibbleCount; i++) {
        const [kx, ky] = offsets[i];
        ctx.fillStyle = i % 2 === 0 ? '#92400e' : '#b45309';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 4.2, 3.1, 0.2 * i, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    const bowlPath = new Path2D();
    bowlPath.moveTo(-22, -2);
    bowlPath.lineTo(-17, -15);
    bowlPath.lineTo(17, -15);
    bowlPath.lineTo(22, -2);
    bowlPath.closePath();

    ctx.fillStyle = isIllustrated ? '#e11d48' : '#ef233c';
    ctx.fill(bowlPath);
    if (isIllustrated) {
      ctx.save();
      ctx.clip(bowlPath);
      ctx.fillStyle = '#9f1239';
      ctx.fillRect(-24, -7, 48, 6);
      ctx.restore();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.stroke(bowlPath);

    ctx.beginPath();
    ctx.ellipse(0, -15, 17, 3.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fda4af';
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-6, -10, 12, 4, 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Huellas temporales de patitas sobre el escritorio.
   */
  drawPawPrints(paws, style) {
    const ctx = this.ctx;
    for (const paw of paws) {
      ctx.save();
      ctx.translate(paw.x, paw.y);
      ctx.rotate(paw.angle);
      ctx.globalAlpha = paw.alpha * (style === 'illustrated' ? 0.3 : 0.24);
      ctx.fillStyle = '#1a1818';

      ctx.beginPath();
      ctx.ellipse(0, 2, 4.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-4.2, -2.8, 1.7, 0, Math.PI * 2);
      ctx.arc(0, -4.2, 1.8, 0, Math.PI * 2);
      ctx.arc(4.2, -2.8, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Partículas (polvo, corazones, notas musicales, Zzz, chispas, miguitas, nubecitas).
   */
  drawParticles(particles, style) {
    const ctx = this.ctx;
    const isIllustrated = style === 'illustrated';

    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.alpha));
      ctx.translate(pt.x, pt.y);
      if (pt.rot) ctx.rotate(pt.rot);

      if (pt.type === 'dust' || pt.type === 'cloud') {
        if (isIllustrated || pt.type === 'cloud') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
          if (pt.type === 'cloud') {
            ctx.arc(-pt.size * 0.65, 2, pt.size * 0.72, 0, Math.PI * 2);
            ctx.arc(pt.size * 0.65, 2, pt.size * 0.7, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.strokeStyle = 'rgba(148,163,184,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-pt.size, 0);
          ctx.lineTo(pt.size, 0);
          ctx.stroke();
        }
      } else if (pt.type === 'crumb') {
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.type === 'heart') {
        const s = pt.size;
        ctx.fillStyle = '#ef233c';
        ctx.strokeStyle = '#151313';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.35);
        ctx.bezierCurveTo(-s * 0.7, -s * 0.35, -s * 1.1, s * 0.35, 0, s * 1.05);
        ctx.bezierCurveTo(s * 1.1, s * 0.35, s * 0.7, -s * 0.35, 0, s * 0.35);
        ctx.fill();
        ctx.stroke();
      } else if (pt.type === 'note') {
        ctx.font = `700 ${Math.round(pt.size)}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(pt.glyph || '♪', 0, 0);
        ctx.fillStyle = isIllustrated ? (pt.color || '#2563eb') : '#111111';
        ctx.fillText(pt.glyph || '♪', 0, 0);
      } else if (pt.type === 'zzz') {
        const sz = pt.size;
        ctx.font = `800 ${Math.round(sz)}px "Comic Sans MS", "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText('Z', 0, 0);
        ctx.fillStyle = '#151313';
        ctx.fillText('Z', 0, 0);
      } else if (pt.type === 'bang') {
        ctx.font = `900 ${Math.round(pt.size)}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(pt.glyph || '!', 0, 0);
        ctx.fillStyle = '#ef4444';
        ctx.fillText(pt.glyph || '!', 0, 0);
      } else if (pt.type === 'snow') {
        ctx.font = `700 ${Math.round(pt.size)}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#0ea5e9';
        ctx.strokeText('❄', 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('❄', 0, 0);
      }
      ctx.restore();
    }
  }

  /**
   * Woodstock clásico.
   */
  drawWoodstock(ws, t) {
    if (!ws || !ws.active) return;
    const ctx = this.ctx;
    const ink = '#151313';

    ctx.save();
    ctx.translate(ws.x, ws.y);
    ctx.scale(ws.facing * ws.scale, ws.scale);
    ctx.rotate(ws.perched ? 0 : Math.sin(t * 14) * 0.12);

    if (!ws.perched) {
      const flap = Math.sin(t * 36) * 0.85;
      ctx.save();
      ctx.translate(-3, -4);
      ctx.rotate(-0.5 + flap);
      ctx.beginPath();
      ctx.ellipse(-4, -3, 6, 3, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.lineTo(-3, 9);
    ctx.moveTo(2, 4);
    ctx.lineTo(3, 9);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-2, 0, 6.5, 5.2, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.bezierCurveTo(-8, -12, 0, -16, 6, -12);
    ctx.bezierCurveTo(11, -11, 14, -9, 13.5, -6.5);
    ctx.bezierCurveTo(12, -4, 7, -3.5, 3, -4);
    ctx.closePath();
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-3, -12.5);
    ctx.lineTo(-6, -18);
    ctx.moveTo(-1, -13.5);
    ctx.lineTo(-1.5, -19.5);
    ctx.moveTo(1.5, -13);
    ctx.lineTo(3.5, -18.5);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (ws.sleeping) {
      ctx.beginPath();
      ctx.moveTo(2, -9.5);
      ctx.lineTo(5, -9.5);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(3.5, -9.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    const flapFront = ws.perched ? 0.2 : Math.sin(t * 36 + 0.5) * 0.9;
    ctx.save();
    ctx.translate(-3, -2);
    ctx.rotate(flapFront);
    ctx.beginPath();
    ctx.ellipse(-4, 0, 5.5, 2.7, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  /**
   * Punto de entrada principal: dibuja a Snoopy usando sus PIEZAS REALES RECORTADAS (Cut-Out Rig).
   */
  drawSnoopy(pet, t) {
    if (!this.partsLoaded) return;
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(pet.x, pet.y);

    const peekZoom = pet.state === 'screen_peek' ? (pet.peekZoom || 1) : 1;
    const isPressedOnGlass = pet.state === 'screen_peek' && pet.peekPhase === 3 && this.parts.glassPress;

    // Sombra de contacto dinámica (se desvanece cuando Snoopy se pega al vidrio)
    const airDist = Math.max(0, pet.groundY - pet.y);
    const shadowFade = isPressedOnGlass ? 0.08 : 1;
    const shadowAlpha = Math.max(0.03, (0.22 - airDist * 0.0012) * shadowFade);
    const shadowScale = Math.max(0.45, 1 - airDist * 0.0025) * Math.min(1.8, peekZoom);
    ctx.save();
    ctx.translate(0, airDist);
    ctx.fillStyle = `rgba(15, 23, 42, ${shadowAlpha.toFixed(3)})`;
    ctx.beginPath();
    const rx = (pet.state === 'sleep' ? 48 : 26) * pet.scale * shadowScale;
    const ry = 5.2 * pet.scale * shadowScale;
    ctx.ellipse(0, -1, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const drawFacing = isPressedOnGlass ? 1 : pet.facing;
    ctx.scale(
      drawFacing * pet.scale * peekZoom * pet.squashX,
      pet.scale * peekZoom * pet.squashY
    );
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Durante las fases de acercarse / alejarse de la pantalla, delegar la caminata al traje actual
    const renderPet =
      pet.state === 'screen_peek' && !isPressedOnGlass
        ? { ...pet, state: pet.peekPhase === 1 ? 'idle' : 'walk' }
        : pet;

    if (isPressedOnGlass) {
      this._drawScreenGlassPress(ctx, pet, t);
    } else if ((renderPet.state === 'loupe_approach' || renderPet.state === 'loupe_watch') && this.parts.loupe1) {
      this._drawLoupeReal(ctx, renderPet, t);
    } else if (renderPet.state === 'christmas') {
      this._drawChristmasSequence(ctx, renderPet, t);
    } else if (renderPet.state === 'get_cold') {
      this._drawGetColdSequence(ctx, renderPet, t);
    } else if (renderPet.state === 'happy_dance' && this.parts.danceSheet) {
      this._drawRealDanceScene(ctx, renderPet, t);
    } else if (renderPet.state === 'read_book' && this.parts.reading) {
      this._drawRelaxedSprite(ctx, this.parts.reading, t, 'read');
    } else if (renderPet.state === 'listen_music' && this.parts.music) {
      this._drawRelaxedSprite(ctx, this.parts.music, t, 'music');
    } else if (renderPet.state === 'petted' && renderPet.outfit === 'classic' && !renderPet.isPoliceGuard && this.parts.hug) {
      this._drawRelaxedSprite(ctx, this.parts.hug, t, 'hug');
    } else if (renderPet.state === 'aviator' && this.parts.aviator) {
      this._drawAviatorReal(ctx, t);
    } else if ((renderPet.isPoliceGuard || renderPet.outfit === 'police') && renderPet.state !== 'sleep' && this.parts.policePatrolBody) {
      this._drawPoliceReal(ctx, renderPet, t);
    } else if (renderPet.outfit === 'santa' && renderPet.state !== 'sleep' && this.parts.xmas10) {
      this._drawSantaReal(ctx, renderPet, t);
    } else if (renderPet.outfit === 'dino' && renderPet.state !== 'sleep' && this.parts.dino) {
      this._drawDinoReal(ctx, renderPet, t);
    } else if (renderPet.outfit === 'joecool' && renderPet.state !== 'sleep') {
      this._drawJoeCoolReal(ctx, renderPet, t);
    } else if (renderPet.outfit === 'puffer' && renderPet.state !== 'sleep' && this.parts.pufferBody) {
      this._drawPufferReal(ctx, renderPet, t);
    } else if (renderPet.state === 'sleep') {
      this._drawSleepingReal(ctx, renderPet, t);
    } else {
      this._drawCutoutSnoopyReal(ctx, renderPet, t);
    }

    ctx.restore();

    // Globito de pensamiento o diálogo estilo Peanuts (sin voltear horizontalmente)
    if (pet.speechText && pet.speechTimer > 0) {
      const bubbleTopY = Math.max(92, pet.y - 116 * pet.scale * peekZoom);
      this._drawSpeechBubble(
        pet.x,
        bubbleTopY,
        pet.speechText,
        pet.speechStyle || 'speech',
        pet.speechTimer,
        pet.speechMaxTimer || 3.5
      );
    }
  }

  /**
   * Dibuja un globo clásico de Peanuts:
   *  - 'thought': óvalo orgánico de tinta negra con dos burbujitas redondas (como tu referencia!)
   *  - 'speech': globito con piquito para exclamaciones rápidas
   * Soporta texto multilínea (\n) y fade-in / fade-out suave.
   */
  _drawSpeechBubble(x, y, text, style = 'speech', timer = 2, maxTimer = 3.5) {
    const ctx = this.ctx;
    const lines = String(text).split('\n');
    const isThought = style === 'thought';

    // Fade-in rápido (0.2s) y fade-out suave (0.45s)
    const elapsed = Math.max(0, maxTimer - timer);
    const fadeIn = Math.min(1, elapsed / 0.22);
    const fadeOut = Math.min(1, timer / 0.45);
    const alpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = isThought
      ? '800 12.5px "Comic Sans MS", "Segoe Print", "Segoe UI", sans-serif'
      : '800 13px "Comic Sans MS", "Segoe UI", sans-serif';

    const lineH = 17;
    let maxLineW = 0;
    for (const ln of lines) {
      const w = ctx.measureText(ln).width;
      if (w > maxLineW) maxLineW = w;
    }

    if (isThought) {
      // Óvalo orgánico estilo Charles Schulz con dos bolitas de pensamiento
      const rx = Math.max(54, maxLineW * 0.5 + 24);
      const ry = Math.max(24, (lines.length * lineH) * 0.5 + 16);
      const cx = Math.max(rx + 14, Math.min(this.width - rx - 14, x - 14));
      const cy = Math.max(ry + 14, y - ry - 14);

      // Sombra sutil
      ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.beginPath();
      ctx.ellipse(cx + 2, cy + 3, rx, ry, -0.02, 0, Math.PI * 2);
      ctx.fill();

      // Óvalo principal blanco con borde de tinta
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#151313';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, -0.02, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dos burbujitas redondas bajando hacia la cabeza de Snoopy (como tu imagen!)
      const b1x = cx + Math.max(-rx * 0.45, Math.min(rx * 0.45, (x - cx) * 0.55));
      const b1y = cy + ry + 5;
      const b2x = b1x + (x - b1x) * 0.35;
      const b2y = b1y + 10;

      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.ellipse(b1x, b1y, 7.2, 5.4, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(b2x, b2y, 4.4, 3.4, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Texto centrado línea por línea
      ctx.fillStyle = '#151313';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const startY = cy - ((lines.length - 1) * lineH) * 0.5;
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, cx, startY + idx * lineH);
      });
    } else {
      const padX = 13;
      const bw = Math.max(82, maxLineW + padX * 2);
      const bh = Math.max(30, lines.length * lineH + 14);
      const bx = Math.max(12, Math.min(this.width - bw - 12, x - bw * 0.5));
      const by = Math.max(12, y - bh);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 3, bw, bh, 12);
      ctx.fill();

      ctx.fillStyle = '#fffdf8';
      ctx.strokeStyle = '#171514';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      const tailX = Math.max(bx + 16, Math.min(bx + bw - 16, x));
      ctx.beginPath();
      ctx.moveTo(tailX - 6, by + bh - 1);
      ctx.lineTo(tailX, by + bh + 9);
      ctx.lineTo(tailX + 7, by + bh - 1);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tailX - 6, by + bh);
      ctx.lineTo(tailX, by + bh + 9);
      ctx.lineTo(tailX + 7, by + bh);
      ctx.stroke();

      ctx.fillStyle = '#151313';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const startY = by + bh * 0.5 - ((lines.length - 1) * lineH) * 0.5;
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, bx + bw * 0.5, startY + idx * lineH);
      });
    }
    ctx.restore();
  }

  /**
   * Secuencia animada de 4 pasos de "¡Hace frío!" sacando la chaqueta y gorro de la caja.
   */
  _drawGetColdSequence(ctx, pet, t) {
    const elapsed = pet.coldElapsed || 0;
    let img = this.parts.cold1;
    let dx = 0;
    let dy = 0;
    let sx = 1;
    let sy = 1;

    if (elapsed < 1.65) {
      // Paso 1: Temblando de frío!
      img = this.parts.cold1;
      dx = Math.sin(t * 58) * 2.4;
      dy = Math.abs(Math.sin(t * 29)) * -1.2;
    } else if (elapsed < 3.0) {
      // Paso 2: Sacando la chaqueta y gorro de la caja de cartón
      img = this.parts.cold2;
      const p = (elapsed - 1.65) / 1.35;
      dy = -Math.sin(p * Math.PI * 3) * 2.5;
      sx = 1 + Math.sin(p * Math.PI * 3) * 0.025;
      sy = 1 - Math.sin(p * Math.PI * 3) * 0.025;
    } else if (elapsed < 4.25) {
      // Paso 3: Metiendo los brazos en la chaqueta azul
      img = this.parts.cold3;
      const p = (elapsed - 3.0) / 1.25;
      dy = -Math.sin(p * Math.PI * 2) * 3;
      sx = 1 + Math.sin(p * Math.PI) * 0.035;
      sy = 1 - Math.sin(p * Math.PI) * 0.03;
    } else {
      // Paso 4: Poniéndose el gorrito naranja
      img = this.parts.cold4;
      const p = Math.min(1, (elapsed - 4.25) / 1.25);
      dy = -Math.sin(p * Math.PI * 2) * 3.5;
      sy = 1 + Math.sin(p * Math.PI) * 0.04;
      sx = 1 - Math.sin(p * Math.PI) * 0.03;
    }

    if (!img) return;
    // Escala natural coincidente con el tamaño del Snoopy clásico (~112px)
    const w = 122, h = 116;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -w * 0.5, -h + 4, w, h);
    ctx.restore();
  }

  /**
   * Snoopy Detective con Lupa (7 poses reales):
   *  - 'loupe_approach': camina hacia el recuadro de texto sosteniendo su lupa (poses 1, 3, 5, 6)
   *  - 'loupe_watch': se inclina y observa atentamente mientras escribes (poses 6, 2, 4, 7)
   */
  _drawLoupeReal(ctx, pet, t) {
    const isWalking = pet.state === 'loupe_approach';
    let img;
    let bob = 0;
    let tilt = 0;

    if (isWalking) {
      const walkFrames = [this.parts.loupe1, this.parts.loupe3, this.parts.loupe5, this.parts.loupe6];
      const idx = Math.floor(Math.abs(pet.walkPhase) * 0.72) % walkFrames.length;
      img = walkFrames[idx] || this.parts.loupe1;
      bob = -Math.abs(Math.sin(pet.walkPhase)) * 4.5;
      tilt = Math.sin(pet.walkPhase) * 0.045 + 0.03;
    } else {
      // Observando atentamente mientras el usuario escribe: alterna entre inclinarse con la lupa
      // hacia arriba, medio y bien pegadito mirando el texto!
      const watchFrames = [this.parts.loupe6, this.parts.loupe2, this.parts.loupe4, this.parts.loupe7];
      const poseIdx = (pet.loupePoseIdx || 0) % watchFrames.length;
      img = watchFrames[poseIdx] || this.parts.loupe6;
      const pulse = pet.loupePulse || 0;
      bob = Math.sin(t * 3.4) * 1.3 - pulse * 3.2;
      tilt = Math.sin(t * 2.1) * 0.03 + pulse * 0.04;
    }

    if (!img) return;
    const dw = 124;
    const dh = 113;
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(tilt);
    ctx.drawImage(img, -dw * 0.5, -dh + 6, dw, dh);
    ctx.restore();
  }

  /**
   * Snoopy aplastando su cachete y patitas contra el cristal de la pantalla mirando al usuario!
   * Incluye respiración suave y un vaho sutil de condensación sobre el vidrio.
   */
  _drawScreenGlassPress(ctx, pet, t) {
    const img = this.parts.glassPress;
    if (!img) return;

    const breath = Math.sin(t * 2.5);
    const sx = 1 + breath * 0.016;
    const sy = 1 - breath * 0.014;
    const wiggle = Math.sin(t * 1.4) * 0.015;
    const dw = 114;
    const dh = 114;

    ctx.save();
    ctx.rotate(wiggle);
    ctx.scale(sx, sy);

    // Sutil halo de vidrio empañado alrededor de la mejilla/patitas pegadas
    const fogAlpha = 0.14 + Math.max(0, breath) * 0.12;
    const grad = ctx.createRadialGradient(-2, -62, 4, -2, -62, 34);
    grad.addColorStop(0, `rgba(224, 242, 254, ${fogAlpha.toFixed(3)})`);
    grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(-2, -62, 34, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(img, -dw * 0.5, -dh + 4, dw, dh);
    ctx.restore();
  }

  /**
   * Escena real de baile de Snoopy sin fondo (72 cuadros extraídos del video oficial, grid 12x6 de 160x160).
   */
  _drawRealDanceScene(ctx, pet, t) {
    const img = this.parts.danceSheet;
    if (!img) return;

    const totalFrames = 72;
    const cols = 12;
    const cellW = 160;
    const cellH = 160;
    const fps = 8.5;

    const elapsed = pet.danceElapsed !== undefined ? pet.danceElapsed : t;
    const frameIdx = Math.floor(elapsed * fps) % totalFrames;
    const col = frameIdx % cols;
    const row = Math.floor(frameIdx / cols);

    // Escala natural coincidente con el Snoopy de escritorio (~104px de alto, pies apoyados en y = 0)
    const dw = 122;
    const dh = 122;
    ctx.drawImage(
      img,
      col * cellW,
      row * cellH,
      cellW,
      cellH,
      -dw * 0.5,
      -dh + 6,
      dw,
      dh
    );
  }

  /**
   * Secuencia animada completa de Navidad (12 cuadros reales):
   *  - Cuadros 1..8: se pone abrigo rojo, barba blanca, botas negras y gorro de Santa
   *  - Cuadros 9..12 (en bucle): hace sonar la campana dorada con rebote festivo!
   */
  _drawChristmasSequence(ctx, pet, t) {
    const idx = Math.max(1, Math.min(12, pet.christmasFrame || 1));
    const key = `xmas${String(idx).padStart(2, '0')}`;
    const img = this.parts[key];
    if (!img) return;

    const isRinging = idx >= 9;
    const bob = isRinging ? -Math.abs(Math.sin(t * 10)) * 3.5 : Math.sin(t * 6) * 1.2;
    const tilt = isRinging ? Math.sin(t * 10) * 0.05 : 0;
    const w = 126, h = 120;

    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(tilt);
    ctx.drawImage(img, -w * 0.5, -h + 4, w, h);
    ctx.restore();
  }

  /**
   * Dibuja una bota negra de Santa Claus alternando en paso real por detrás del abrigo rojo.
   */
  _drawSantaBoot(ctx, phase, stride, lift, isRunning, isBack) {
    const boot = this.parts.santaBoot;
    if (!boot) return;
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    const swing = Math.max(0, -s);
    const fx = c * stride;
    const fy = -Math.pow(swing, 0.85) * lift;
    const rot = swing > 0.05 ? (-c * (isRunning ? 0.42 : 0.32) + 0.04) : (-c * (isRunning ? 0.22 : 0.14));

    ctx.save();
    ctx.translate(2 + fx, -14 + fy);
    ctx.rotate(rot);
    if (isBack) ctx.filter = 'brightness(0.75)';
    ctx.drawImage(boot, -17, -18, 35, 35);
    ctx.restore();
  }

  /**
   * Snoopy vestido de Santa Claus con caminata animada real (botas negras alternando a 60fps
   * debajo del abrigo rojo + campana dorada balanceándose con cada paso!).
   */
  _drawSantaReal(ctx, pet, t) {
    const st = pet.state;
    const isRun = st === 'run' || st === 'grab_cursor' || st === 'chase_cursor';
    const isWalk =
      st === 'walk' || st === 'guard_patrol' || st === 'drag_note' || st === 'go_roof' || st === 'go_eat';
    const isStalk = st === 'stalk';
    const isDragged = st === 'dragged';
    const isPetted = st === 'petted';
    const isEat = st === 'eat';
    const cycle = pet.walkPhase;

    // Usar el rig articulado (cuerpo normalizado + botas negras reales alternando)
    const hasRig = this.parts.santaBody1 && this.parts.santaBody2 && this.parts.santaBoot;
    if (!hasRig) return;

    const bellStep = isWalk || isRun
      ? Math.floor(Math.abs(cycle) * 0.55) % 2
      : isPetted
        ? Math.floor(t * 5) % 2
        : 0;
    const bodyImg = bellStep === 1 ? this.parts.santaBody2 : this.parts.santaBody1;

    let bob = Math.sin(t * 2.6) * 1.1;
    let lean = 0;

    if (isWalk) {
      bob = -Math.abs(Math.sin(cycle)) * 3.8;
      lean = st === 'drag_note' ? -0.07 : Math.sin(cycle) * 0.04 + 0.025;
      this._drawSantaBoot(ctx, cycle + Math.PI, 10.5, 7.5, false, true);
      this._drawSantaBoot(ctx, cycle, 10.5, 7.5, false, false);
    } else if (isRun) {
      bob = -Math.abs(Math.sin(cycle)) * 6.5 - 1;
      lean = st === 'grab_cursor' ? -0.09 : Math.sin(cycle) * 0.06 + 0.07;
      this._drawSantaBoot(ctx, cycle + Math.PI, 14, 10.5, true, true);
      this._drawSantaBoot(ctx, cycle, 14, 10.5, true, false);
    } else if (isStalk) {
      bob = 3 - Math.abs(Math.sin(cycle)) * 2.2;
      lean = 0.11;
      this._drawSantaBoot(ctx, cycle + Math.PI, 9, 6, false, true);
      this._drawSantaBoot(ctx, cycle, 9, 6, false, false);
    } else if (isDragged) {
      const kick = t * 18;
      lean = Math.max(-0.34, Math.min(0.34, -pet.vx * pet.facing * 0.0013));
      this._drawSantaBoot(ctx, kick + Math.PI, 11, 9, true, true);
      this._drawSantaBoot(ctx, kick, 11, 9, true, false);
    } else {
      if (isEat) {
        bob = 4 + Math.sin(t * 16) * 2;
        lean = 0.28;
      } else if (isPetted) {
        bob = Math.sin(t * 9) * 2.2;
        lean = Math.sin(t * 8) * 0.05;
      }
      // De pie quieto: las dos botas negras apoyadas firmemente en el suelo
      ctx.save();
      ctx.filter = 'brightness(0.76)';
      ctx.drawImage(this.parts.santaBoot, -20, -32, 35, 35);
      ctx.restore();
      ctx.drawImage(this.parts.santaBoot, -10, -32, 35, 35);
    }

    // Abrigo rojo + cabeza + barba + campana dorada por encima de las botas
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(lean);
    ctx.drawImage(bodyImg, -55, -120, 122, 113);
    ctx.restore();
  }

  /**
   * Traje de Dinosaurio REAL (camina dando saltitos adorables de dinosaurio!).
   */
  _drawDinoReal(ctx, pet, t) {
    const st = pet.state;
    const isMoving =
      st === 'walk' || st === 'guard_patrol' || st === 'run' || st === 'stalk' || st === 'grab_cursor' ||
      st === 'chase_cursor' || st === 'drag_note' || st === 'go_roof' || st === 'go_eat';
    const isDance = st === 'happy_dance';
    const isDragged = st === 'dragged';

    let bob = Math.sin(t * 2.8) * 1.4;
    let tilt = Math.sin(t * 1.5) * 0.02;
    let sx = 1;
    let sy = 1;

    if (isDance) {
      const dp = t * 13;
      bob = -Math.abs(Math.sin(dp)) * 12;
      tilt = Math.sin(dp * 0.5) * 0.14;
      sx = 1 + Math.sin(dp) * 0.05;
      sy = 1 - Math.sin(dp) * 0.05;
    } else if (isDragged) {
      tilt = Math.max(-0.4, Math.min(0.4, -pet.vx * pet.facing * 0.0014));
      bob = Math.sin(t * 18) * 2;
    } else if (isMoving) {
      // Saltitos tiernos de dinosaurio al caminar o correr!
      const isRun = st === 'run' || st === 'grab_cursor' || st === 'chase_cursor';
      const hop = Math.abs(Math.sin(pet.walkPhase * (isRun ? 1.05 : 0.85)));
      bob = -hop * (isRun ? 12 : 7.5);
      tilt = Math.sin(pet.walkPhase * (isRun ? 1.05 : 0.85)) * 0.09 + (isRun ? 0.08 : 0.03);
      sx = 1 + (1 - hop) * 0.045;
      sy = 1 - (1 - hop) * 0.045;
    } else if (st === 'eat') {
      bob = 5 + Math.sin(t * 16) * 2.5;
      tilt = 0.34;
    } else if (st === 'petted') {
      bob = Math.sin(t * 9) * 2.5;
      tilt = Math.sin(t * 8) * 0.07;
    }

    const w = 112, h = 112;
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);
    ctx.drawImage(this.parts.dino, -w * 0.5, -h + 4, w, h);
    ctx.restore();
  }

  /**
   * Poses relajadas reales: leyendo un libro azul, escuchando vinilo con audífonos, o abrazando a Woodstock.
   */
  _drawRelaxedSprite(ctx, img, t, mode) {
    let bob = Math.sin(t * 2.4) * 1.2;
    let tilt = 0;
    let sx = 1;
    let sy = 1;

    if (mode === 'music') {
      // Balanceo rítmico disfrutando la música con audífonos!
      tilt = Math.sin(t * 5.2) * 0.07;
      bob = -Math.abs(Math.sin(t * 5.2)) * 2.6;
      sx = 1 + Math.sin(t * 5.2) * 0.02;
      sy = 1 - Math.sin(t * 5.2) * 0.02;
    } else if (mode === 'hug') {
      const pulse = Math.sin(t * 7) * 0.035;
      sx = 1 + pulse;
      sy = 1 - pulse;
      tilt = Math.sin(t * 4.5) * 0.05;
    } else {
      // Leyendo tranquilo (respiración suave)
      const br = Math.sin(t * 2.2) * 0.015;
      sx = 1 - br;
      sy = 1 + br;
    }

    const w = 110, h = 110;
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -w * 0.5, -h + 4, w, h);
    ctx.restore();
  }

  /**
   * Snoopy Policía REAL (6 poses):
   *  - Patrulla / porra / enojado con patitas delgadas alternando por detrás
   *  - Poses de acción: ¡Alto! (halt), Silbato (whistle) y Saludo policial (salute)
   */
  _drawPoliceReal(ctx, pet, t) {
    const st = pet.state;
    const pose = pet.policePose || 'patrol';
    const rigScale = 0.54;

    // Poses completas de pie (¡Alto!, Silbato, Saludo policial)
    if (pose === 'halt' || pose === 'whistle' || pose === 'salute') {
      const img =
        pose === 'halt'
          ? this.parts.policeHalt
          : pose === 'whistle'
            ? this.parts.policeWhistle
            : this.parts.policeSalute;
      if (!img) return;
      const w = 104, h = 120;
      const vibX = pose === 'whistle' ? Math.sin(t * 48) * 1.4 : 0;
      const bobY = pose === 'salute' ? Math.sin(t * 6) * -1.2 : Math.sin(t * 3) * 0.8;
      ctx.save();
      ctx.translate(vibX, bobY);
      ctx.drawImage(img, -w * 0.5, -h + 4, w, h);
      ctx.restore();
      return;
    }

    const isRun = st === 'run' || st === 'grab_cursor' || st === 'chase_cursor' || pose === 'angry';
    const isWalk =
      st === 'walk' || st === 'guard_patrol' || st === 'drag_note' || st === 'go_roof' || st === 'go_eat';
    const isStalk = st === 'stalk';
    const isDance = st === 'happy_dance';
    const isDragged = st === 'dragged';
    const isEat = st === 'eat';
    const isPetted = st === 'petted';
    const cycle = pet.walkPhase;

    // Elegir cuerpo policial (patrulla normal, con porra o enojado!)
    const bodyImg =
      pose === 'angry' || st === 'stalk' || st === 'grab_cursor'
        ? this.parts.policeAngryBody
        : pose === 'baton' || st === 'happy_dance'
          ? this.parts.policeBatonBody
          : this.parts.policePatrolBody;

    ctx.save();
    ctx.scale(rigScale, rigScale);

    let bob = Math.sin(t * 2.8) * 1.4;
    let lean = 0;

    if (isWalk && !isRun) {
      bob = -Math.abs(Math.sin(cycle)) * 6;
      lean = st === 'drag_note' ? -0.09 : 0.03;
      this._drawRealFoot(ctx, cycle + Math.PI, 17, 11, false, true);
      this._drawRealFoot(ctx, cycle, 17, 11, false, false);
    } else if (isRun) {
      bob = -Math.abs(Math.sin(cycle)) * 11 - 1;
      lean = st === 'grab_cursor' ? -0.11 : 0.08;
      this._drawRealFoot(ctx, cycle + Math.PI, 22, 16, true, true);
      this._drawRealFoot(ctx, cycle, 22, 16, true, false);
    } else if (isStalk) {
      bob = 5 - Math.abs(Math.sin(cycle)) * 3;
      lean = 0.14;
      this._drawRealFoot(ctx, cycle + Math.PI, 15, 9, false, true);
      this._drawRealFoot(ctx, cycle, 15, 9, false, false);
    } else if (isDance) {
      const dp = t * 14;
      bob = -Math.abs(Math.sin(dp)) * 14;
      lean = Math.sin(dp * 0.5) * 0.12;
      this._drawRealFoot(ctx, dp + Math.PI, 14, 16, true, true);
      this._drawRealFoot(ctx, dp, 14, 16, true, false);
    } else if (isDragged) {
      const kick = t * 20;
      lean = Math.max(-0.36, Math.min(0.36, -pet.vx * pet.facing * 0.0013));
      this._drawRealFoot(ctx, kick + Math.PI, 18, 14, true, true);
      this._drawRealFoot(ctx, kick, 18, 14, true, false);
    } else {
      if (isEat) {
        bob = 6 + Math.sin(t * 16) * 3;
        lean = 0.34;
      } else if (isPetted) {
        bob = Math.sin(t * 9) * 3;
        lean = Math.sin(t * 8) * 0.06;
      }
      ctx.save();
      ctx.filter = 'brightness(0.94)';
      ctx.translate(-10, -21);
      ctx.drawImage(this.parts.foot, -32, -30);
      ctx.restore();
      ctx.save();
      ctx.translate(8, -21);
      ctx.drawImage(this.parts.foot, -32, -30);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(lean);
    ctx.drawImage(bodyImg, -95, -214);
    ctx.restore();

    ctx.restore();
  }

  /**
   * Snoopy caminando/corriendo CON SU CHAQUETA AZUL REAL + GORRITO NARANJA
   * y sus dos patitas delgadas alternando por detrás!
   */
  _drawPufferReal(ctx, pet, t) {
    const st = pet.state;
    const isRun = st === 'run' || st === 'grab_cursor' || st === 'chase_cursor';
    const isWalk =
      st === 'walk' || st === 'guard_patrol' || st === 'drag_note' || st === 'go_roof' || st === 'go_eat';
    const isStalk = st === 'stalk';
    const isDance = st === 'happy_dance';
    const isDragged = st === 'dragged';
    const isPetted = st === 'petted';
    const isEat = st === 'eat';
    const cycle = pet.walkPhase;

    const rigScale = 0.56;
    ctx.save();
    ctx.scale(rigScale, rigScale);

    let bob = Math.sin(t * 2.8) * 1.4;
    let lean = 0;

    if (isWalk) {
      bob = -Math.abs(Math.sin(cycle)) * 6;
      lean = st === 'drag_note' ? -0.09 : 0.03;
      this._drawRealFoot(ctx, cycle + Math.PI, 16, 10, false, true);
      this._drawRealFoot(ctx, cycle, 16, 10, false, false);
    } else if (isRun) {
      bob = -Math.abs(Math.sin(cycle)) * 11 - 2;
      lean = st === 'grab_cursor' ? -0.11 : 0.1;
      this._drawRealFoot(ctx, cycle + Math.PI, 21, 15, true, true);
      this._drawRealFoot(ctx, cycle, 21, 15, true, false);
    } else if (isStalk) {
      bob = 5 - Math.abs(Math.sin(cycle)) * 3;
      lean = 0.15;
      this._drawRealFoot(ctx, cycle + Math.PI, 14, 9, false, true);
      this._drawRealFoot(ctx, cycle, 14, 9, false, false);
    } else if (isDance) {
      const dp = t * 14;
      bob = -Math.abs(Math.sin(dp)) * 14;
      lean = Math.sin(dp * 0.5) * 0.12;
      this._drawRealFoot(ctx, dp + Math.PI, 14, 15, true, true);
      this._drawRealFoot(ctx, dp, 14, 15, true, false);
    } else if (isDragged) {
      const kick = t * 20;
      lean = Math.max(-0.36, Math.min(0.36, -pet.vx * pet.facing * 0.0013));
      this._drawRealFoot(ctx, kick + Math.PI, 18, 14, true, true);
      this._drawRealFoot(ctx, kick, 18, 14, true, false);
    } else {
      if (isEat) {
        bob = 6 + Math.sin(t * 16) * 3;
        lean = 0.34;
      } else if (isPetted) {
        bob = Math.sin(t * 9) * 3;
        lean = Math.sin(t * 8) * 0.06;
      }
      ctx.save();
      ctx.filter = 'brightness(0.94)';
      ctx.translate(-10, -21);
      ctx.drawImage(this.parts.foot, -32, -30);
      ctx.restore();
      ctx.save();
      ctx.translate(8, -21);
      ctx.drawImage(this.parts.foot, -32, -30);
      ctx.restore();
    }

    // Cuerpo REAL de la chaqueta azul + gorro naranja encima de las patitas
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(lean);
    ctx.drawImage(this.parts.pufferBody, -110, -206);
    ctx.restore();

    ctx.restore();
  }

  /**
   * Dibuja una pata delgada redondeada completa moviéndose detrás del cuerpo de Snoopy.
   */
  _drawRealFoot(ctx, phase, stride, lift, isRunning, isBack) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    const swing = Math.max(0, -s);
    const fx = c * stride;
    const fy = -Math.pow(swing, 0.85) * lift;
    const rot = swing > 0.05 ? (-c * (isRunning ? 0.46 : 0.36) + 0.05) : (-c * (isRunning ? 0.28 : 0.2));

    ctx.save();
    if (isBack) {
      ctx.filter = 'brightness(0.94)';
    }
    ctx.translate(fx - 2, fy - 22);
    ctx.rotate(rot);
    ctx.drawImage(this.parts.foot, -32, -30);
    ctx.restore();
  }

  /**
   * CUT-OUT RIG PRINCIPAL: 100% piezas reales de tu secuencia, con pies alternando a 60fps!
   */
  _drawCutoutSnoopyReal(ctx, pet, t) {
    const st = pet.state;
    const isRun = st === 'run' || st === 'grab_cursor' || st === 'chase_cursor';
    const isWalk =
      st === 'walk' || st === 'guard_patrol' || st === 'drag_note' || st === 'go_roof' || st === 'go_eat';
    const isStalk = st === 'stalk';
    const isDance = st === 'happy_dance';
    const isDragged = st === 'dragged';
    const isPetted = st === 'petted';
    const isEat = st === 'eat';
    const isAviator = st === 'aviator';
    const isSit = st === 'sit_sniff';

    const cycle = pet.walkPhase;
    const breath = Math.sin(t * 2.9) * 1.6;

    // Escala base del rig (las piezas originales son 160x200; 0.56 -> altura ~108px muy nítida)
    const rigScale = 0.56;

    ctx.save();
    ctx.scale(rigScale, rigScale);

    // 1) Calcular parámetros de movimiento según estado
    let bob = 0;
    let bodyLean = 0;
    let headTilt = 0;
    let useRunTorso = false;
    let headImg = this.parts.headSmile;

    if (isWalk) {
      bob = -Math.abs(Math.sin(cycle)) * 7;
      bodyLean = st === 'drag_note' ? -0.1 : 0.03;
      headTilt = Math.sin(cycle * 2) * 0.04;
      headImg = this.parts.headSmile;
    } else if (isRun) {
      bob = -Math.abs(Math.sin(cycle)) * 13 - 2;
      bodyLean = st === 'grab_cursor' ? -0.13 : 0.11;
      headTilt = st === 'grab_cursor' ? 0.06 : -0.05 + Math.sin(cycle * 2) * 0.05;
      useRunTorso = true;
      headImg = this.parts.headHappy;
    } else if (isStalk) {
      bob = 6 - Math.abs(Math.sin(cycle)) * 4;
      bodyLean = 0.18;
      headTilt = -0.12;
      headImg = this.parts.headNeutral;
    } else if (isDance) {
      const dp = t * 14;
      bob = -Math.abs(Math.sin(dp)) * 16;
      bodyLean = Math.sin(dp * 0.5) * 0.14;
      headTilt = -0.24 + Math.sin(dp) * 0.1;
      useRunTorso = Math.floor(t * 6) % 2 === 0;
      headImg = this.parts.headHappy;
    } else if (isDragged) {
      bob = Math.sin(t * 20) * 3;
      bodyLean = Math.max(-0.4, Math.min(0.4, -pet.vx * pet.facing * 0.0014));
      headTilt = -0.08;
      useRunTorso = true;
      headImg = this.parts.headNeutral;
    } else if (isEat) {
      const chomp = Math.sin(t * 16);
      bob = 8 + chomp * 4;
      bodyLean = 0.42;
      headTilt = 0.22 + chomp * 0.12;
      headImg = this.parts.headSmile;
    } else if (isPetted) {
      bob = Math.sin(t * 9) * 3;
      headTilt = -0.14 + Math.sin(t * 8) * 0.08;
      useRunTorso = true;
      headImg = this.parts.headHappy;
    } else if (isAviator) {
      bob = 14 + Math.sin(t * 16) * 1.5;
      bodyLean = -0.04;
      headTilt = -0.08 + Math.sin(t * 10) * 0.03;
      useRunTorso = true;
      headImg = this.parts.headNeutral;
    } else if (isSit) {
      bob = 14 + breath * 0.6;
      headTilt = pet.lookY * 0.14 + Math.sin(t * 6) * 0.03;
      headImg = this.parts.headNeutral;
    } else {
      // Idle vivo con respiración sutil y mirada hacia tu mouse
      bob = breath * 0.8;
      headTilt = pet.lookY * 0.13 + Math.sin(t * 1.4) * 0.025;
      headImg = this.parts.headSmile;
    }

    // 2) Bufanda del Barón Rojo ondeando detrás del cuello si está en modo aviador
    if (isAviator) {
      this._drawAviatorScarf(ctx, t, bob);
    }

    // 3) AMBAS PATAS REDONDEADAS DETRÁS DEL CUERPO REDONDO (alternando 180°!)
    if (isWalk) {
      this._drawRealFoot(ctx, cycle + Math.PI, 18, 11, false, true);
      this._drawRealFoot(ctx, cycle, 18, 11, false, false);
    } else if (isRun) {
      this._drawRealFoot(ctx, cycle + Math.PI, 24, 18, true, true);
      this._drawRealFoot(ctx, cycle, 24, 18, true, false);
    } else if (isStalk) {
      this._drawRealFoot(ctx, cycle + Math.PI, 16, 10, false, true);
      this._drawRealFoot(ctx, cycle, 16, 10, false, false);
    } else if (isDance) {
      const dp = t * 14;
      this._drawRealFoot(ctx, dp + Math.PI, 15, 17, true, true);
      this._drawRealFoot(ctx, dp, 15, 17, true, false);
    } else if (isDragged) {
      const kick = t * 20;
      this._drawRealFoot(ctx, kick + Math.PI, 20, 16, true, true);
      this._drawRealFoot(ctx, kick, 20, 16, true, false);
    } else if (isSit || isAviator) {
      ctx.save();
      ctx.translate(10, -22);
      ctx.rotate(-0.08);
      ctx.drawImage(this.parts.foot, -32, -30);
      ctx.restore();
    } else {
      ctx.save();
      ctx.filter = 'brightness(0.94)';
      ctx.translate(-9, -22);
      ctx.drawImage(this.parts.foot, -32, -30);
      ctx.restore();

      ctx.save();
      ctx.translate(8, -22);
      ctx.drawImage(this.parts.foot, -32, -30);
      ctx.restore();
    }

    // 4) TORSO REAL + CABEZA REAL ENCIMA (con pivote exacto en el cuello!)
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(bodyLean);

    const torsoImg = useRunTorso ? this.parts.torsoRun : this.parts.torsoWalk;
    ctx.drawImage(torsoImg, -74, -196);

    // Cabeza real pivotando suavemente en el cuello (74, 95 dentro del sprite 160x200)
    ctx.save();
    ctx.translate(0, -101);
    ctx.rotate(headTilt);
    ctx.drawImage(headImg, -74, -95);

    // Casco y gafas de aviador sobre la cabeza real en modo Barón Rojo
    if (isAviator) {
      this._drawAviatorHelmetOverlay(ctx);
    }
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  /**
   * Snoopy durmiendo boca arriba REAL (recortado de tu imagen oficial, con oreja larga colgando,
   * patita colgando sobre el techo rojo y Woodstock en su pancita) con respiración suave!
   */
  _drawSleepingReal(ctx, pet, t) {
    if (!this.parts.sleep) return;
    const breathScale = 1 + Math.sin(t * 2.1) * 0.025;
    const w = 126;
    const h = 109;
    // La línea del techo en snoopy_sleep_real.png está exactamente en 0.589 * h
    const anchorY = 0.589 * h;

    ctx.save();
    // Si duerme sobre el techo de la casita, no dibujamos doble sombra ni volteamos su orientación icónica
    ctx.scale(pet.facing, 1); // deshacer flip horizontal para mantener la pose icónica siempre igual
    ctx.scale(1, breathScale);
    ctx.drawImage(this.parts.sleep, -w * 0.5, -anchorY + 2, w, h);
    ctx.restore();
  }

  /**
   * Snoopy Barón Rojo + Woodstock REAL recortado de tu imagen oficial, vibrando heroicamente en el techo!
   */
  _drawAviatorReal(ctx, t) {
    const rumbleY = Math.sin(t * 42) * 1.2;
    const tilt = Math.sin(t * 6) * 0.025;
    const w = 132, h = 108;
    ctx.save();
    ctx.translate(0, rumbleY);
    ctx.rotate(tilt);
    ctx.drawImage(this.parts.aviator, -w * 0.5, -h + 4, w, h);
    ctx.restore();
  }

  /**
   * Joe Cool REAL (extraído limpio de tu imagen oficial, animado con actitud cool a 60fps!).
   */
  _drawJoeCoolReal(ctx, pet, t) {
    const st = pet.state;
    const isMoving =
      st === 'walk' || st === 'guard_patrol' || st === 'run' || st === 'stalk' || st === 'grab_cursor' ||
      st === 'chase_cursor' || st === 'drag_note' || st === 'go_roof' || st === 'go_eat';
    const isDance = st === 'happy_dance';
    const isDragged = st === 'dragged';

    let bob = Math.sin(t * 2.8) * 1.5;
    let tilt = Math.sin(t * 1.6) * 0.025;
    let sx = 1;
    let sy = 1;

    if (isDance) {
      bob = -Math.abs(Math.sin(t * 13)) * 10;
      tilt = Math.sin(t * 6.5) * 0.14;
      sx = 1 + Math.sin(t * 13) * 0.04;
      sy = 1 - Math.sin(t * 13) * 0.04;
    } else if (isDragged) {
      tilt = Math.max(-0.4, Math.min(0.4, -pet.vx * pet.facing * 0.0014));
      bob = Math.sin(t * 18) * 2;
    } else if (isMoving) {
      const freq = (st === 'run' || st === 'grab_cursor') ? 1.2 : 0.85;
      bob = -Math.abs(Math.sin(pet.walkPhase * freq)) * (st === 'run' ? 8 : 4.5);
      tilt = Math.sin(pet.walkPhase * freq) * 0.08 + (st === 'run' ? 0.09 : 0.03);
      sx = 1 + Math.sin(pet.walkPhase * freq * 2) * 0.025;
      sy = 1 - Math.sin(pet.walkPhase * freq * 2) * 0.025;
    }

    const w = 104, h = 114;
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);
    ctx.drawImage(this.parts.joeCool, -w * 0.5, -h + 3, w, h);
    ctx.restore();
  }

  _drawAviatorScarf(ctx, t, bob) {
    ctx.save();
    ctx.translate(-10, -100 + bob);
    const w1 = Math.sin(t * 15) * 10;
    const w2 = Math.cos(t * 15 - 1.2) * 15;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(-30, -10 + w1, -60, 8 + w2, -88, -4 + w1 * 0.9);
    ctx.lineTo(-84, 12 + w1 * 0.9);
    ctx.bezierCurveTo(-56, 22 + w2, -28, 4 + w1, 0, 8);
    ctx.closePath();
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.strokeStyle = '#151313';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-72, -2 + w1 * 0.8);
    ctx.lineTo(-70, 11 + w1 * 0.8);
    ctx.stroke();
    ctx.restore();
  }

  _drawAviatorHelmetOverlay(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-40, -30);
    ctx.bezierCurveTo(-42, -62, -18, -82, 12, -76);
    ctx.bezierCurveTo(28, -72, 36, -62, 36, -54);
    ctx.bezierCurveTo(16, -58, -10, -48, -26, -26);
    ctx.closePath();
    ctx.fillStyle = '#78350f';
    ctx.fill();
    ctx.strokeStyle = '#151313';
    ctx.lineWidth = 3.6;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#151313';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(22, -60, 10, 7.5, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(20, -62.5, 3.4, 2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

window.SnoopyRenderer = SnoopyRenderer;
