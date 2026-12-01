class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public volume = 0.85;

  // Persistent continuous vehicle engine audio nodes
  private vehEngine: {
    vehicleId: string;
    oscMain: OscillatorNode;
    oscSub: OscillatorNode;
    lfo: OscillatorNode;
    lfoGain: GainNode;
    filter: BiquadFilterNode;
    masterGain: GainNode;
  } | null = null;
  private railClackAccum = 0;

  private ensure(): AudioContext | null {
    if (this.muted || this.volume <= 0.001) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      return null;
    }
    return this.ctx;
  }

  private gain(val: number): number {
    return Math.max(0.001, val * this.volume);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopVehicleEngine();
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.volume <= 0.001) this.stopVehicleEngine();
  }

  public click() {
    const c = this.ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(540, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(240, c.currentTime + 0.055);
    g.gain.setValueAtTime(this.gain(0.11), c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.06);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + 0.065);
  }

  public gunshot(weaponIdx: number) {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime;

    const osc = c.createOscillator();
    const og = c.createGain();
    osc.type = weaponIdx === 1 ? 'sawtooth' : 'triangle';
    const baseF = weaponIdx === 1 ? 148 : weaponIdx === 2 ? 122 : 196;
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (weaponIdx === 1 ? 0.25 : 0.12));
    og.gain.setValueAtTime(this.gain(weaponIdx === 1 ? 0.32 : 0.24), now);
    og.gain.exponentialRampToValueAtTime(0.001, now + (weaponIdx === 1 ? 0.27 : 0.14));
    osc.connect(og);
    og.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.29);

    const dur = weaponIdx === 1 ? 0.34 : weaponIdx === 2 ? 0.24 : 0.15;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.85);
    }
    const noise = c.createBufferSource();
    noise.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(weaponIdx === 1 ? 1180 : weaponIdx === 2 ? 880 : 1650, now);
    const ng = c.createGain();
    ng.gain.setValueAtTime(this.gain(0.28), now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(flt);
    flt.connect(ng);
    ng.connect(c.destination);
    noise.start(now);
  }

  public reload() {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime;
    [0, 0.22].forEach((delay, idx) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(idx === 0 ? 310 : 490, now + delay);
      g.gain.setValueAtTime(this.gain(0.07), now + delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.06);
      o.connect(g);
      g.connect(c.destination);
      o.start(now + delay);
      o.stop(now + delay + 0.07);
    });
  }

  public hit() {
    const c = this.ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(900, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(420, c.currentTime + 0.05);
    g.gain.setValueAtTime(this.gain(0.15), c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.06);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + 0.065);
  }

  public headshot() {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(1480, now);
    o.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    g.gain.setValueAtTime(this.gain(0.22), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    o.connect(g);
    g.connect(c.destination);
    o.start(now);
    o.stop(now + 0.17);
  }

  public whistle() {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime;
    [392, 493.88, 587.33].forEach((freq) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now);
      o.frequency.linearRampToValueAtTime(freq * 0.96, now + 0.55);
      g.gain.setValueAtTime(this.gain(0.08), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + 0.65);
    });
  }

  public dispatchPing() {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime;
    [660, 880].forEach((freq, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + i * 0.07);
      g.gain.setValueAtTime(this.gain(0.09), now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.14);
      o.connect(g);
      g.connect(c.destination);
      o.start(now + i * 0.07);
      o.stop(now + i * 0.07 + 0.15);
    });
  }

  public booyah() {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(this.gain(0.13), now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
      o.connect(g);
      g.connect(c.destination);
      o.start(now + i * 0.09);
      o.stop(now + i * 0.09 + 0.38);
    });
  }

  public playKillstreak(kills: number): KillstreakInfo | null {
    const info = getKillstreakForCount(kills);
    if (!info) return null;

    const c = this.ensure();
    if (c) {
      const now = c.currentTime;
      const tierPatterns: Record<
        KillstreakTier,
        { notes: number[]; step: number; wave: OscillatorType; bass: number; shimmer: boolean }
      > = {
        double: { notes: [523.25, 659.25], step: 0.095, wave: 'triangle', bass: 110, shimmer: false },
        triple: { notes: [523.25, 659.25, 783.99], step: 0.085, wave: 'sawtooth', bass: 130.81, shimmer: false },
        quadra: { notes: [440, 554.37, 659.25, 880], step: 0.075, wave: 'sawtooth', bass: 98, shimmer: true },
        rampage: { notes: [392, 523.25, 659.25, 783.99, 1046.5], step: 0.07, wave: 'sawtooth', bass: 82.41, shimmer: true },
        mega: { notes: [440, 587.33, 739.99, 880, 1174.66], step: 0.068, wave: 'square', bass: 73.42, shimmer: true },
        unstoppable: { notes: [523.25, 659.25, 783.99, 1046.5, 1318.5], step: 0.065, wave: 'sawtooth', bass: 65.41, shimmer: true },
        savage: { notes: [493.88, 622.25, 739.99, 987.77, 1244.5], step: 0.065, wave: 'sawtooth', bass: 61.74, shimmer: true },
        godlike: { notes: [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98], step: 0.06, wave: 'sawtooth', bass: 55, shimmer: true },
        legendary: { notes: [587.33, 739.99, 880, 1174.66, 1479.98, 1760], step: 0.058, wave: 'sawtooth', bass: 55, shimmer: true },
      };

      const pattern = tierPatterns[info.tier];

      // Sub-bass impact drop for dramatic killstreak punch
      const sub = c.createOscillator();
      const subGain = c.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(pattern.bass * 1.6, now);
      sub.frequency.exponentialRampToValueAtTime(pattern.bass * 0.55, now + 0.34);
      subGain.gain.setValueAtTime(this.gain(0.24), now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      sub.connect(subGain);
      subGain.connect(c.destination);
      sub.start(now);
      sub.stop(now + 0.38);

      // Filtered synth fanfare notes unique to the killstreak tier
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(pattern.shimmer ? 3200 : 2100, now);
      filter.Q.setValueAtTime(2.4, now);
      filter.connect(c.destination);

      pattern.notes.forEach((freq, idx) => {
        const startAt = now + idx * pattern.step;
        const isLast = idx === pattern.notes.length - 1;
        const dur = isLast ? 0.42 : 0.16;

        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = pattern.wave;
        osc.frequency.setValueAtTime(freq, startAt);
        if (isLast) {
          osc.frequency.linearRampToValueAtTime(freq * 1.015, startAt + dur);
        }
        g.gain.setValueAtTime(0.001, startAt);
        g.gain.linearRampToValueAtTime(this.gain(isLast ? 0.16 : 0.12), startAt + 0.014);
        g.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
        osc.connect(g);
        g.connect(filter);
        osc.start(startAt);
        osc.stop(startAt + dur + 0.02);

        if (pattern.shimmer && isLast) {
          const hi = c.createOscillator();
          const hg = c.createGain();
          hi.type = 'triangle';
          hi.frequency.setValueAtTime(freq * 2, startAt + 0.03);
          hg.gain.setValueAtTime(this.gain(0.08), startAt + 0.03);
          hg.gain.exponentialRampToValueAtTime(0.001, startAt + 0.45);
          hi.connect(hg);
          hg.connect(c.destination);
          hi.start(startAt + 0.03);
          hi.stop(startAt + 0.48);
        }
      });
    }

    // Crisp announcer voice bite via SpeechSynthesis (gracefully ignored if unavailable)
    if (!this.muted && this.volume > 0.05 && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(info.label.toLowerCase());
        utterance.rate = info.kills >= 5 ? 1.16 : 1.08;
        utterance.pitch = info.kills >= 7 ? 0.82 : 0.92;
        utterance.volume = Math.max(0.1, Math.min(1, this.volume));
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore if browser blocks or lacks speech synthesis voices
      }
    }

    return info;
  }

  /**
   * Continuous real-time procedural engine sound tailored to all 15 vehicle classes
   * (V12 supercars, diesel tractors/buses/trucks, train locomotive + rail clacks,
   * helicopter rotor thump, jet airplane turbine, marine boat motor, magic broom/carpet hum).
   */
  public updateVehicleEngine(
    vehicleId: string,
    speedAbs: number,
    maxSpeed: number,
    dt: number,
    onRail = false
  ) {
    if (this.muted || this.volume <= 0.001) {
      this.stopVehicleEngine();
      return;
    }
    const c = this.ensure();
    if (!c) return;

    const profile = this.getVehicleSoundProfile(vehicleId);

    if (!this.vehEngine || this.vehEngine.vehicleId !== vehicleId) {
      this.stopVehicleEngine();
      try {
        const oscMain = c.createOscillator();
        const oscSub = c.createOscillator();
        const lfo = c.createOscillator();
        const lfoGain = c.createGain();
        const filter = c.createBiquadFilter();
        const masterGain = c.createGain();

        oscMain.type = profile.mainWave;
        oscSub.type = profile.subWave;
        lfo.type = 'sine';

        oscMain.frequency.setValueAtTime(profile.idleHz, c.currentTime);
        oscSub.frequency.setValueAtTime(profile.idleHz * profile.subRatio, c.currentTime);
        lfo.frequency.setValueAtTime(profile.lfoIdleHz, c.currentTime);
        lfoGain.gain.setValueAtTime(profile.lfoDepth, c.currentTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(profile.filterBaseHz, c.currentTime);
        filter.Q.setValueAtTime(profile.filterQ, c.currentTime);

        masterGain.gain.setValueAtTime(0.001, c.currentTime);

        oscMain.connect(filter);
        oscSub.connect(filter);
        lfo.connect(lfoGain);
        lfoGain.connect(masterGain.gain);
        filter.connect(masterGain);
        masterGain.connect(c.destination);

        oscMain.start();
        oscSub.start();
        lfo.start();

        this.vehEngine = { vehicleId, oscMain, oscSub, lfo, lfoGain, filter, masterGain };
      } catch {
        return;
      }
    }

    const eng = this.vehEngine;
    if (!eng) return;

    const norm = Math.max(0, Math.min(1.25, speedAbs / Math.max(8, maxSpeed)));
    const now = c.currentTime;
    const targetHz = profile.idleHz + norm * (profile.maxHz - profile.idleHz);
    const targetLfo = profile.lfoIdleHz + norm * (profile.lfoMaxHz - profile.lfoIdleHz);
    const targetFilter = profile.filterBaseHz + norm * profile.filterSpanHz;
    const targetGain = this.gain(profile.baseGain + norm * profile.speedGain);

    eng.oscMain.frequency.setTargetAtTime(targetHz, now, 0.06);
    eng.oscSub.frequency.setTargetAtTime(targetHz * profile.subRatio, now, 0.06);
    eng.lfo.frequency.setTargetAtTime(targetLfo, now, 0.07);
    eng.filter.frequency.setTargetAtTime(targetFilter, now, 0.08);
    eng.masterGain.gain.setTargetAtTime(targetGain, now, 0.07);

    // Authentic rhythmic steel rail clack when Train rolls along the train tracks!
    if (vehicleId === 'train' && onRail && speedAbs > 3.2) {
      this.railClackAccum += speedAbs * dt;
      if (this.railClackAccum >= 11.5) {
        this.railClackAccum = 0;
        const cl = c.createOscillator();
        const cg = c.createGain();
        cl.type = 'square';
        cl.frequency.setValueAtTime(165, now);
        cl.frequency.exponentialRampToValueAtTime(72, now + 0.045);
        cg.gain.setValueAtTime(this.gain(0.065), now);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        cl.connect(cg);
        cg.connect(c.destination);
        cl.start(now);
        cl.stop(now + 0.06);
      }
    }
  }

  public stopVehicleEngine() {
    if (!this.vehEngine) return;
    const eng = this.vehEngine;
    this.vehEngine = null;
    try {
      const c = this.ctx;
      if (c) {
        eng.masterGain.gain.setTargetAtTime(0.0001, c.currentTime, 0.03);
      }
      window.setTimeout(() => {
        try {
          eng.oscMain.stop();
          eng.oscSub.stop();
          eng.lfo.stop();
          eng.oscMain.disconnect();
          eng.oscSub.disconnect();
          eng.lfo.disconnect();
          eng.filter.disconnect();
          eng.masterGain.disconnect();
        } catch {
          // Already stopped
        }
      }, 90);
    } catch {
      // Ignore cleanup errors
    }
  }

  public playVehicleHorn(vehicleId: string) {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime;

    if (vehicleId === 'train') {
      this.whistle();
      return;
    }

    if (vehicleId === 'firetruck') {
      // Two-tone emergency siren burst
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(660, now);
      o.frequency.linearRampToValueAtTime(920, now + 0.22);
      o.frequency.linearRampToValueAtTime(640, now + 0.44);
      g.gain.setValueAtTime(this.gain(0.11), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + 0.5);
      return;
    }

    if (vehicleId === 'magic_broom' || vehicleId === 'magic_carpet') {
      [784, 1046.5, 1318.5].forEach((f, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + i * 0.05);
        g.gain.setValueAtTime(this.gain(0.09), now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.26);
        o.connect(g);
        g.connect(c.destination);
        o.start(now + i * 0.05);
        o.stop(now + i * 0.05 + 0.28);
      });
      return;
    }

    const isHeavy =
      vehicleId === 'bus' ||
      vehicleId === 'dumper' ||
      vehicleId === 'harvester' ||
      vehicleId === 'tractor' ||
      vehicleId === 'backhoe' ||
      vehicleId === 'boat';
    const freqs = isHeavy ? [185, 233] : [370, 466];
    freqs.forEach((f) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(this.gain(0.085), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + 0.32);
    });
  }

  private getVehicleSoundProfile(vehicleId: string): {
    mainWave: OscillatorType;
    subWave: OscillatorType;
    idleHz: number;
    maxHz: number;
    subRatio: number;
    lfoIdleHz: number;
    lfoMaxHz: number;
    lfoDepth: number;
    filterBaseHz: number;
    filterSpanHz: number;
    filterQ: number;
    baseGain: number;
    speedGain: number;
  } {
    if (vehicleId === 'carbon_v12' || vehicleId === 'aero_p1' || vehicleId === 'concept_gt') {
      return {
        mainWave: 'sawtooth',
        subWave: 'triangle',
        idleHz: 78,
        maxHz: 235,
        subRatio: 1.5,
        lfoIdleHz: 11,
        lfoMaxHz: 26,
        lfoDepth: 0.012,
        filterBaseHz: 340,
        filterSpanHz: 1150,
        filterQ: 3.2,
        baseGain: 0.045,
        speedGain: 0.07,
      };
    }
    if (vehicleId === 'helicopter') {
      return {
        mainWave: 'sawtooth',
        subWave: 'sine',
        idleHz: 62,
        maxHz: 115,
        subRatio: 0.5,
        lfoIdleHz: 7.5,
        lfoMaxHz: 14.5,
        lfoDepth: 0.048,
        filterBaseHz: 260,
        filterSpanHz: 420,
        filterQ: 2.0,
        baseGain: 0.065,
        speedGain: 0.04,
      };
    }
    if (vehicleId === 'airplane') {
      return {
        mainWave: 'sawtooth',
        subWave: 'triangle',
        idleHz: 118,
        maxHz: 310,
        subRatio: 2.0,
        lfoIdleHz: 16,
        lfoMaxHz: 34,
        lfoDepth: 0.014,
        filterBaseHz: 520,
        filterSpanHz: 1400,
        filterQ: 1.8,
        baseGain: 0.055,
        speedGain: 0.065,
      };
    }
    if (vehicleId === 'train') {
      return {
        mainWave: 'sawtooth',
        subWave: 'square',
        idleHz: 46,
        maxHz: 94,
        subRatio: 0.5,
        lfoIdleHz: 3.4,
        lfoMaxHz: 11.5,
        lfoDepth: 0.036,
        filterBaseHz: 210,
        filterSpanHz: 460,
        filterQ: 2.4,
        baseGain: 0.06,
        speedGain: 0.055,
      };
    }
    if (vehicleId === 'boat') {
      return {
        mainWave: 'triangle',
        subWave: 'sawtooth',
        idleHz: 64,
        maxHz: 168,
        subRatio: 0.5,
        lfoIdleHz: 5.5,
        lfoMaxHz: 14,
        lfoDepth: 0.018,
        filterBaseHz: 300,
        filterSpanHz: 700,
        filterQ: 1.5,
        baseGain: 0.045,
        speedGain: 0.055,
      };
    }
    if (vehicleId === 'ufo_saucer') {
      return {
        mainWave: 'sine',
        subWave: 'triangle',
        idleHz: 185,
        maxHz: 490,
        subRatio: 1.5,
        lfoIdleHz: 6.2,
        lfoMaxHz: 18.0,
        lfoDepth: 0.022,
        filterBaseHz: 720,
        filterSpanHz: 1650,
        filterQ: 4.2,
        baseGain: 0.042,
        speedGain: 0.052,
      };
    }
    if (vehicleId === 'magic_broom' || vehicleId === 'magic_carpet') {
      return {
        mainWave: 'sine',
        subWave: 'triangle',
        idleHz: 240,
        maxHz: 440,
        subRatio: 1.5,
        lfoIdleHz: 4.5,
        lfoMaxHz: 9.5,
        lfoDepth: 0.016,
        filterBaseHz: 900,
        filterSpanHz: 1200,
        filterQ: 3.5,
        baseGain: 0.035,
        speedGain: 0.045,
      };
    }
    // Heavy Diesel: harvester, tractor, backhoe, dumper, bus, firetruck
    return {
      mainWave: 'sawtooth',
      subWave: 'square',
      idleHz: 52,
      maxHz: 126,
      subRatio: 0.5,
      lfoIdleHz: 6.5,
      lfoMaxHz: 16,
      lfoDepth: 0.024,
      filterBaseHz: 220,
      filterSpanHz: 520,
      filterQ: 2.2,
      baseGain: 0.052,
      speedGain: 0.055,
    };
  }

  private createWhiteNoiseBuffer(c: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = c.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * durationSec));
    const buf = c.createBuffer(1, len, sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  /**
   * Distinct vehicle armor penetration SFX: high-energy tungsten crack + piercing metallic ring.
   */
  public vehicleArmorPierce() {
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime;

    const o1 = c.createOscillator();
    const g1 = c.createGain();
    o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(1680, t);
    o1.frequency.exponentialRampToValueAtTime(520, t + 0.14);
    g1.gain.setValueAtTime(this.gain(0.18), t);
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o1.connect(g1).connect(c.destination);
    o1.start(t);
    o1.stop(t + 0.16);

    const o2 = c.createOscillator();
    const g2 = c.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(2520, t);
    o2.frequency.exponentialRampToValueAtTime(1240, t + 0.085);
    g2.gain.setValueAtTime(this.gain(0.15), t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    o2.connect(g2).connect(c.destination);
    o2.start(t);
    o2.stop(t + 0.105);
  }

  /**
   * Distinct vehicle chassis / hull hit SFX: dull hollow steel clank & ricochet thump.
   */
  public vehicleChassisHit() {
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime;

    const o = c.createOscillator();
    const bp = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(410, t);
    o.frequency.exponentialRampToValueAtTime(145, t + 0.11);
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, t);
    bp.Q.value = 3.2;
    g.gain.setValueAtTime(this.gain(0.14), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(bp).connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.13);
  }

  /**
   * Heavy vehicle collision / destruction boom + metallic crunch.
   */
  public vehicleCollision(intensity = 1.0) {
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime;
    const scale = Math.max(0.25, Math.min(1.5, intensity));

    const boom = c.createOscillator();
    const bg = c.createGain();
    boom.type = 'triangle';
    boom.frequency.setValueAtTime(140, t);
    boom.frequency.exponentialRampToValueAtTime(34, t + 0.32);
    bg.gain.setValueAtTime(this.gain(0.26 * scale), t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    boom.connect(bg).connect(c.destination);
    boom.start(t);
    boom.stop(t + 0.36);

    const src = c.createBufferSource();
    src.buffer = this.createWhiteNoiseBuffer(c, 0.28);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + 0.26);
    const ng = c.createGain();
    ng.gain.setValueAtTime(this.gain(0.22 * scale), t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
    src.connect(lp).connect(ng).connect(c.destination);
    src.start(t);
    src.stop(t + 0.28);
  }

  /**
   * Loot chest latch unlock + tier-scaled ascending chime.
   */
  public chestOpen(tier: 'common' | 'rare' | 'epic' | 'legendary') {
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime;

    const latch = c.createOscillator();
    const lg = c.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(290, t);
    latch.frequency.exponentialRampToValueAtTime(92, t + 0.06);
    lg.gain.setValueAtTime(this.gain(0.15), t);
    lg.gain.exponentialRampToValueAtTime(0.001, t + 0.068);
    latch.connect(lg).connect(c.destination);
    latch.start(t);
    latch.stop(t + 0.072);

    const chords: Record<'common' | 'rare' | 'epic' | 'legendary', number[]> = {
      common: [440, 554],
      rare: [523, 659, 784],
      epic: [587, 740, 880, 1175],
      legendary: [523, 659, 784, 1046, 1318],
    };
    chords[tier].forEach((freq, idx) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = tier === 'legendary' ? 'triangle' : 'sine';
      const st = t + 0.04 + idx * 0.055;
      o.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(this.gain(0.12), st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.24);
      o.connect(g).connect(c.destination);
      o.start(st);
      o.stop(st + 0.26);
    });
  }

  /**
   * Terrain-aware procedural footstep sound effects (grass, sand, concrete, metal).
   */
  public playFootstep(surface: TerrainSurface, sprinting: boolean, crouching: boolean) {
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime;
    const volScale = crouching ? 0.42 : sprinting ? 1.15 : 0.78;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    if (surface === 'metal') {
      const o1 = c.createOscillator();
      const o2 = c.createOscillator();
      const bp = c.createBiquadFilter();
      const g = c.createGain();
      o1.type = 'triangle';
      o2.type = 'square';
      o1.frequency.setValueAtTime(520 * pitchJitter, t);
      o1.frequency.exponentialRampToValueAtTime(210 * pitchJitter, t + 0.09);
      o2.frequency.setValueAtTime(1180 * pitchJitter, t);
      o2.frequency.exponentialRampToValueAtTime(640 * pitchJitter, t + 0.065);
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, t);
      bp.Q.value = 3.8;
      g.gain.setValueAtTime(this.gain(0.095 * volScale), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      o1.connect(bp);
      o2.connect(bp);
      bp.connect(g).connect(c.destination);
      o1.start(t);
      o2.start(t);
      o1.stop(t + 0.12);
      o2.stop(t + 0.08);
      return;
    }

    if (surface === 'concrete') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(240 * pitchJitter, t);
      o.frequency.exponentialRampToValueAtTime(68, t + 0.055);
      g.gain.setValueAtTime(this.gain(0.115 * volScale), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.065);

      const src = c.createBufferSource();
      src.buffer = this.createWhiteNoiseBuffer(c, 0.04);
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1400, t);
      const ng = c.createGain();
      ng.gain.setValueAtTime(this.gain(0.065 * volScale), t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
      src.connect(hp).connect(ng).connect(c.destination);
      src.start(t);
      src.stop(t + 0.042);
      return;
    }

    if (surface === 'sand') {
      const src = c.createBufferSource();
      src.buffer = this.createWhiteNoiseBuffer(c, 0.11);
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400 * pitchJitter, t);
      bp.Q.value = 1.4;
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(this.gain(0.095 * volScale), t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      src.connect(bp).connect(g).connect(c.destination);
      src.start(t);
      src.stop(t + 0.11);
      return;
    }

    // Grass: soft foliage brush + low earth thud
    const src = c.createBufferSource();
    src.buffer = this.createWhiteNoiseBuffer(c, 0.09);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(860 * pitchJitter, t);
    bp.Q.value = 0.9;
    const ng = c.createGain();
    ng.gain.setValueAtTime(this.gain(0.072 * volScale), t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    src.connect(bp).connect(ng).connect(c.destination);
    src.start(t);
    src.stop(t + 0.09);

    const thud = c.createOscillator();
    const tg = c.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(115 * pitchJitter, t);
    thud.frequency.exponentialRampToValueAtTime(48, t + 0.055);
    tg.gain.setValueAtTime(this.gain(0.07 * volScale), t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    thud.connect(tg).connect(c.destination);
    thud.start(t);
    thud.stop(t + 0.065);
  }
}

export type TerrainSurface = 'grass' | 'sand' | 'concrete' | 'metal';

export type KillstreakTier =
  | 'double'
  | 'triple'
  | 'quadra'
  | 'rampage'
  | 'mega'
  | 'unstoppable'
  | 'savage'
  | 'godlike'
  | 'legendary';

export interface KillstreakInfo {
  kills: number;
  label: string;
  tier: KillstreakTier;
  accentHex: string;
}

export function getKillstreakForCount(kills: number): KillstreakInfo | null {
  switch (kills) {
    case 2:
      return { kills, label: 'DOUBLE KILL', tier: 'double', accentHex: '#f59e0b' };
    case 3:
      return { kills, label: 'TRIPLE KILL', tier: 'triple', accentHex: '#f97316' };
    case 4:
      return { kills, label: 'QUADRA KILL', tier: 'quadra', accentHex: '#ef4444' };
    case 5:
      return { kills, label: 'RAMPAGE', tier: 'rampage', accentHex: '#ec4899' };
    case 6:
      return { kills, label: 'MEGA KILL', tier: 'mega', accentHex: '#a855f7' };
    case 7:
      return { kills, label: 'UNSTOPPABLE', tier: 'unstoppable', accentHex: '#06b6d4' };
    case 8:
      return { kills, label: 'SAVAGE', tier: 'savage', accentHex: '#10b981' };
    case 10:
      return { kills, label: 'GODLIKE', tier: 'godlike', accentHex: '#facc15' };
    default:
      if (kills >= 15 && kills % 5 === 0) {
        return { kills, label: 'LEGENDARY', tier: 'legendary', accentHex: '#fde047' };
      }
      return null;
  }
}

export const audioFX = new ProceduralAudioEngine();
