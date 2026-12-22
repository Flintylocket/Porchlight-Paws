/**
 * 100% procedural Web Audio ASMR synthesizer for Porchlight & Paws.
 * Generates relaxing Winchester, KY evening ambience (breeze, soft crickets,
 * wind chimes) and gentle tactile foley for footsteps, gathering, crafting,
 * Braille dot clicks, embossing, and Denver's gentle bark cues.
 */

// Warm F major pentatonic frequencies for calming chimes & Braille dots
const DOT_FREQS = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]; // C4 D4 E4 G4 A4 C5
const CHIME_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export class AsmrAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private ambientEnabled = true;
  private started = false;
  private cricketTimer: number | null = null;
  private chimeTimer: number | null = null;
  private stepToggle = false;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.7;
    this.masterGain.connect(this.ctx.destination);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = this.ambientEnabled ? 0.35 : 0;
    this.ambientGain.connect(this.masterGain);

    // Build reusable soft pink-ish noise buffer (3s)
    const length = this.ctx.sampleRate * 3;
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    this.startAmbientBed();
    this.started = true;
  }

  private startAmbientBed() {
    if (!this.ctx || !this.ambientGain || !this.noiseBuffer) return;

    // Gentle Kentucky breeze through oak trees
    const breeze = this.ctx.createBufferSource();
    breeze.buffer = this.noiseBuffer;
    breeze.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.6;

    // Subtle slow sway on breeze cutoff
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const breezeGain = this.ctx.createGain();
    breezeGain.gain.value = 0.55;

    breeze.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(this.ambientGain);
    breeze.start();

    // Soft rhythmic evening crickets
    const scheduleCricket = () => {
      if (!this.ctx || !this.ambientGain) return;
      if (!this.muted && this.ambientEnabled && this.ctx.state === 'running') {
        this.playCricketChirp(Math.random() * 1.1 - 0.55);
      }
      const next = 2400 + Math.random() * 3200;
      this.cricketTimer = window.setTimeout(scheduleCricket, next);
    };
    this.cricketTimer = window.setTimeout(scheduleCricket, 1200);

    // Occasional distant porch wind chime
    const scheduleChime = () => {
      if (!this.ctx || !this.ambientGain) return;
      if (!this.muted && this.ambientEnabled && this.ctx.state === 'running') {
        const freq = CHIME_FREQS[Math.floor(Math.random() * CHIME_FREQS.length)];
        this.playSoftChime(freq, 0.045, 2.2, Math.random() * 0.8 - 0.4);
      }
      const next = 5500 + Math.random() * 6500;
      this.chimeTimer = window.setTimeout(scheduleChime, next);
    };
    this.chimeTimer = window.setTimeout(scheduleChime, 3400);
  }

  private playCricketChirp(pan = 0) {
    if (!this.ctx || !this.ambientGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3850 + Math.random() * 250, t);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < 3; i++) {
      const s = t + i * 0.075;
      g.gain.linearRampToValueAtTime(0.018, s + 0.018);
      g.gain.linearRampToValueAtTime(0.0001, s + 0.055);
    }

    osc.connect(g);
    this.routeWithPan(g, this.ambientGain, pan);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  private routeWithPan(node: AudioNode, dest: AudioNode, pan: number) {
    if (!this.ctx) return;
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      panner.connect(dest);
    } else {
      node.connect(dest);
    }
  }

  private playSoftChime(freq: number, volume = 0.09, decay = 1.4, pan = 0) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    osc.type = 'sine';
    harm.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    harm.frequency.setValueAtTime(freq * 2.003, t);

    const g = this.ctx.createGain();
    const hg = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);

    hg.gain.setValueAtTime(0.0001, t);
    hg.gain.linearRampToValueAtTime(volume * 0.22, t + 0.008);
    hg.gain.exponentialRampToValueAtTime(0.0001, t + decay * 0.55);

    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    this.routeWithPan(g, this.masterGain, pan);

    osc.start(t);
    harm.start(t);
    osc.stop(t + decay + 0.05);
    harm.stop(t + decay + 0.05);
  }

  private playNoiseBurst(
    freq: number,
    q: number,
    volume: number,
    duration: number,
    filterType: BiquadFilterType = 'bandpass',
    pan = 0,
  ) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    src.connect(filter);
    filter.connect(g);
    this.routeWithPan(g, this.masterGain, pan);

    src.start(t, Math.random() * 1.5, duration + 0.05);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.08);
    }
  }

  setAmbientEnabled(enabled: boolean) {
    this.ambientEnabled = enabled;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(enabled ? 0.35 : 0, this.ctx.currentTime, 0.15);
    }
  }

  isStarted() {
    return this.started;
  }

  playFootstep(onWood = false) {
    if (this.muted || !this.ctx) return;
    this.stepToggle = !this.stepToggle;
    const base = onWood ? 210 : 520;
    const jitter = this.stepToggle ? 1 : 1.12;
    this.playNoiseBurst(base * jitter, onWood ? 2.2 : 0.9, onWood ? 0.075 : 0.045, 0.065, 'bandpass');
  }

  playBrailleDot(dotNumber: number, active: boolean) {
    this.unlock();
    if (this.muted || !this.ctx) return;
    const idx = Math.max(0, Math.min(5, dotNumber - 1));
    const freq = DOT_FREQS[idx] * (active ? 1 : 0.78);
    // Gentle wooden stylus click + warm kalimba tone
    this.playNoiseBurst(active ? 1650 : 950, 3.0, active ? 0.09 : 0.045, 0.032, 'bandpass');
    this.playSoftChime(freq, active ? 0.11 : 0.045, active ? 0.65 : 0.3, (dotNumber > 3 ? 0.28 : -0.28));
  }

  playBrailleEmbossSuccess() {
    this.unlock();
    if (this.muted || !this.ctx) return;
    // Soft paper press thump + warm harp arpeggio
    this.playNoiseBurst(320, 1.5, 0.16, 0.11, 'lowpass');
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      window.setTimeout(() => {
        this.playSoftChime(freq, 0.1, 1.35, (i - 1.5) * 0.18);
      }, i * 75);
    });
  }

  playBrailleTryAgain() {
    this.unlock();
    if (this.muted || !this.ctx) return;
    this.playSoftChime(293.66, 0.08, 0.5, -0.1);
    window.setTimeout(() => this.playSoftChime(261.63, 0.07, 0.6, 0.1), 110);
  }

  playGather(category: 'trash' | 'garden' | 'fabric') {
    this.unlock();
    if (this.muted || !this.ctx) return;
    if (category === 'trash') {
      // Soft tin cap clink & brass button tap
      this.playSoftChime(1180, 0.055, 0.45, -0.2);
      window.setTimeout(() => this.playSoftChime(1520, 0.045, 0.35, 0.15), 70);
      this.playNoiseBurst(2100, 1.8, 0.06, 0.09, 'bandpass');
    } else if (category === 'garden') {
      // Crisp soothing leaf rustle + berry pop
      this.playNoiseBurst(1400, 0.7, 0.11, 0.18, 'bandpass');
      this.playSoftChime(659.25, 0.07, 0.55, 0);
    } else {
      // Soft woven cotton swoosh
      this.playNoiseBurst(820, 0.65, 0.1, 0.24, 'bandpass');
      this.playSoftChime(440, 0.06, 0.6, 0.15);
    }
  }

  playCraft(category: 'art' | 'food' | 'clothing') {
    this.unlock();
    if (this.muted || !this.ctx) return;
    if (category === 'art') {
      this.playNoiseBurst(1700, 1.2, 0.08, 0.22, 'bandpass');
      this.playSoftChime(587.33, 0.09, 1.1, -0.2);
      window.setTimeout(() => this.playSoftChime(880, 0.09, 1.2, 0.2), 110);
    } else if (category === 'food') {
      this.playNoiseBurst(2400, 1.4, 0.09, 0.32, 'highpass');
      this.playSoftChime(523.25, 0.09, 1.1, 0);
      window.setTimeout(() => this.playSoftChime(659.25, 0.085, 1.2, 0.15), 120);
    } else {
      this.playNoiseBurst(1200, 2.1, 0.075, 0.16, 'bandpass');
      this.playSoftChime(659.25, 0.085, 1.0, -0.15);
      window.setTimeout(() => this.playSoftChime(783.99, 0.09, 1.2, 0.15), 110);
    }
  }

  playSell() {
    this.unlock();
    if (this.muted || !this.ctx) return;
    [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((freq, i) => {
      window.setTimeout(() => {
        this.playSoftChime(freq, 0.095, 1.15, (i - 2) * 0.14);
      }, i * 65);
    });
  }

  playDenverHint(pan = 0) {
    this.unlock();
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    // Soft affectionate double-woof (friendly low-pitched rat terrier chirp)
    const woof = (offset: number, startF: number, endF: number) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(startF, t + offset);
      osc.frequency.exponentialRampToValueAtTime(endF, t + offset + 0.09);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + offset);
      g.gain.linearRampToValueAtTime(0.11, t + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.11);

      osc.connect(filter);
      filter.connect(g);
      this.routeWithPan(g, this.masterGain, pan);
      osc.start(t + offset);
      osc.stop(t + offset + 0.13);
    };
    woof(0, 340, 220);
    woof(0.16, 410, 250);
    // Gentle directional chime following the woof
    window.setTimeout(() => this.playSoftChime(783.99, 0.06, 0.9, pan), 280);
  }

  playDirectionalPing(pan: number) {
    if (this.muted || !this.ctx) return;
    this.playSoftChime(659.25, 0.045, 0.5, pan);
  }

  playIvanPurrMeow() {
    this.unlock();
    if (this.muted || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    // Gentle rising-falling cute cat chirp/meow
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.14);
    osc.frequency.exponentialRampToValueAtTime(480, t + 0.36);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(g);
    this.routeWithPan(g, this.masterGain, 0.12);
    osc.start(t);
    osc.stop(t + 0.42);
    // Soft low purr hum
    const purr = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    const pg = this.ctx.createGain();
    purr.type = 'triangle';
    purr.frequency.value = 112;
    lfo.frequency.value = 24;
    lfoG.gain.value = 0.025;
    pg.gain.value = 0.03;
    lfo.connect(lfoG);
    lfoG.connect(pg.gain);
    purr.connect(pg);
    this.routeWithPan(pg, this.masterGain, 0.12);
    purr.start(t + 0.08);
    lfo.start(t + 0.08);
    purr.stop(t + 0.95);
    lfo.stop(t + 0.95);
  }

  playMiniGameStep(step: number, kind: 'art' | 'food' | 'clothing') {
    this.unlock();
    if (this.muted || !this.ctx) return;
    const freq = CHIME_FREQS[Math.min(CHIME_FREQS.length - 1, Math.max(0, step))];
    if (kind === 'art') {
      this.playNoiseBurst(2100, 2.2, 0.06, 0.06, 'bandpass');
      this.playSoftChime(freq, 0.095, 0.65, (step - 1.5) * 0.2);
    } else if (kind === 'food') {
      this.playNoiseBurst(680 + step * 140, 1.0, 0.09, 0.16, 'bandpass');
      this.playSoftChime(freq * 0.85, 0.09, 0.7, 0);
    } else {
      this.playNoiseBurst(1600, 2.4, 0.075, 0.05, 'bandpass');
      this.playSoftChime(freq * 1.12, 0.085, 0.55, (step - 1.5) * 0.22);
    }
  }

  playCustomerArrive() {
    if (this.muted || !this.ctx) return;
    this.playSoftChime(880, 0.06, 0.75, 0.45);
    window.setTimeout(() => this.playSoftChime(1046.5, 0.055, 0.85, 0.45), 110);
  }

  dispose() {
    if (this.cricketTimer !== null) window.clearTimeout(this.cricketTimer);
    if (this.chimeTimer !== null) window.clearTimeout(this.chimeTimer);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
