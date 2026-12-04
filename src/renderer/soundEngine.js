/**
 * Motor de sonidos suaves y expresivos usando Web Audio API pura (sin archivos externos).
 * Incluye efectos cálidos y discretos para ladrido tierno, Happy Dance, máquina de escribir,
 * Woodstock, caricias, aterrizaje, comer y Barón Rojo.
 */
class SnoopySoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.volume = 0.18;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _playTone({ type = 'sine', freqStart, freqEnd = null, duration = 0.12, delay = 0, gain = 0.2 }) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    const peak = Math.max(0.001, gain * this.volume);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Ladrito alegre y suave */
  playBark() {
    this._playTone({ type: 'triangle', freqStart: 420, freqEnd: 680, duration: 0.06, gain: 0.55 });
    this._playTone({ type: 'triangle', freqStart: 620, freqEnd: 340, duration: 0.09, delay: 0.055, gain: 0.45 });
  }

  /** Sonido pícaro al robar el cursor */
  playMischief() {
    this._playTone({ type: 'triangle', freqStart: 520, freqEnd: 780, duration: 0.08, gain: 0.5 });
    this._playTone({ type: 'sine', freqStart: 780, freqEnd: 980, duration: 0.09, delay: 0.07, gain: 0.45 });
  }

  /** Melodía cortita alegre estilo piano jazz suave para Happy Dance */
  playHappyDance() {
    const notes = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99]; // C5 E5 G5 E5 A5 G5
    notes.forEach((f, i) => {
      this._playTone({
        type: 'triangle',
        freqStart: f,
        freqEnd: f * 1.005,
        duration: 0.14,
        delay: i * 0.11,
        gain: 0.36
      });
    });
  }

  /** Sonidito cálido al recibir caricias */
  playHeart() {
    this._playTone({ type: 'sine', freqStart: 660, freqEnd: 880, duration: 0.11, gain: 0.35 });
    this._playTone({ type: 'sine', freqStart: 880, freqEnd: 1046, duration: 0.14, delay: 0.09, gain: 0.32 });
  }

  /** Rebote elástico suave al aterrizar */
  playLand() {
    this._playTone({ type: 'sine', freqStart: 220, freqEnd: 95, duration: 0.11, gain: 0.5 });
  }

  /** Claqueteo rápido de máquina de escribir cuando trae una nota */
  playTypewriter() {
    for (let i = 0; i < 4; i++) {
      this._playTone({
        type: 'square',
        freqStart: 900 + Math.random() * 350,
        freqEnd: 400,
        duration: 0.025,
        delay: i * 0.055,
        gain: 0.14
      });
    }
    // Pequeño "ding" de retorno de carro
    this._playTone({ type: 'sine', freqStart: 1760, freqEnd: 1750, duration: 0.24, delay: 0.25, gain: 0.22 });
  }

  /** Pío tierno de Woodstock */
  playWoodstock() {
    this._playTone({ type: 'sine', freqStart: 1380, freqEnd: 1920, duration: 0.07, gain: 0.28 });
    this._playTone({ type: 'sine', freqStart: 1620, freqEnd: 2150, duration: 0.07, delay: 0.09, gain: 0.26 });
    this._playTone({ type: 'sine', freqStart: 1500, freqEnd: 1850, duration: 0.06, delay: 0.18, gain: 0.22 });
  }

  /** Comiendo del plato (crunch suave) */
  playEat() {
    for (let i = 0; i < 3; i++) {
      this._playTone({
        type: 'triangle',
        freqStart: 320 + i * 45,
        freqEnd: 180,
        duration: 0.06,
        delay: i * 0.12,
        gain: 0.35
      });
    }
  }

  /** Motorcito de avioneta imaginaria del Barón Rojo */
  playAviator() {
    this._playTone({ type: 'sawtooth', freqStart: 150, freqEnd: 240, duration: 0.28, gain: 0.18 });
    this._playTone({ type: 'triangle', freqStart: 330, freqEnd: 440, duration: 0.2, delay: 0.12, gain: 0.25 });
  }

  /** Escalofrío / brr suave cuando dice "¡Hace frío!" */
  playShiver() {
    for (let i = 0; i < 5; i++) {
      this._playTone({
        type: 'sine',
        freqStart: i % 2 === 0 ? 640 : 560,
        freqEnd: i % 2 === 0 ? 590 : 620,
        duration: 0.065,
        delay: i * 0.06,
        gain: 0.22
      });
    }
  }

  /** Silbato de policía trinado suave (para Snoopy Policía) */
  playWhistle() {
    for (let i = 0; i < 6; i++) {
      this._playTone({
        type: 'sine',
        freqStart: i % 2 === 0 ? 2350 : 2680,
        freqEnd: i % 2 === 0 ? 2680 : 2320,
        duration: 0.055,
        delay: i * 0.05,
        gain: 0.24
      });
    }
  }

  /** Campana navideña dorada brillante (ding-dong metálico suave) */
  playBell(high = true) {
    const base = high ? 1318.5 : 1046.5; // E6 o C6 brillante
    // Fundamental + armónico metálico de campana
    this._playTone({ type: 'sine', freqStart: base, freqEnd: base * 0.996, duration: 0.48, gain: 0.36 });
    this._playTone({ type: 'triangle', freqStart: base * 2.02, freqEnd: base * 2.0, duration: 0.28, gain: 0.16 });
    this._playTone({ type: 'sine', freqStart: base * 3.01, freqEnd: base * 2.98, duration: 0.16, gain: 0.09 });
  }
}

window.SnoopySoundEngine = SnoopySoundEngine;
