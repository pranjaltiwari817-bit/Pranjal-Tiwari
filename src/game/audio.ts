import { AudioMixSettings } from './types';

/**
 * Procedural Web Audio synthesizer for vehicle engines, emergency sirens, tire screech,
 * collision impact, ambient music tracks, footsteps, horn, rain, and city ambience.
 * Zero external audio files — 100% immune to 404s and CORS issues.
 */
export class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private effectsGain: GainNode | null = null;
  private envGain: GainNode | null = null;

  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenTimer = 0;

  private ambienceGain: GainNode | null = null;
  private rainGain: GainNode | null = null;

  private enabled = true;
  private initialized = false;
  private stepTimer = 0;
  private screechCooldown = 0;

  private mix: AudioMixSettings = {
    master: 80,
    music: 45,
    effects: 85,
    environment: 70,
  };

  private musicTrack = 0; // 0 = off, 1..4 = synth music tracks
  private musicStep = 0;
  private musicTimer = 0;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.connect(this.masterGain);

    this.effectsGain = this.ctx.createGain();
    this.effectsGain.connect(this.masterGain);

    this.envGain = this.ctx.createGain();
    this.envGain.connect(this.masterGain);

    this.applyMix();

    // Engine Synth
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 180;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;

    this.engineSubOsc = this.ctx.createOscillator();
    this.engineSubOsc.type = 'triangle';
    this.engineSubOsc.frequency.value = 28;

    this.engineOsc.connect(this.engineFilter);
    this.engineSubOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.effectsGain);

    this.engineOsc.start();
    this.engineSubOsc.start();

    // Emergency Siren Synth
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 650;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.effectsGain);
    this.sirenOsc.start();

    // Soft Noise Buffer for City Ambience & Rain
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const citySource = this.ctx.createBufferSource();
    citySource.buffer = noiseBuffer;
    citySource.loop = true;
    const cityFilter = this.ctx.createBiquadFilter();
    cityFilter.type = 'bandpass';
    cityFilter.frequency.value = 260;
    cityFilter.Q.value = 0.7;
    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.05;
    citySource.connect(cityFilter);
    cityFilter.connect(this.ambienceGain);
    this.ambienceGain.connect(this.envGain);
    citySource.start();

    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1100;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.envGain);
    rainSource.start();

    this.initialized = true;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.applyMix();
  }

  public setAudioMix(mix: AudioMixSettings): void {
    this.mix = { ...mix };
    this.applyMix();
  }

  public setMusicTrack(track: number): void {
    this.musicTrack = Math.max(0, Math.min(4, Math.round(track)));
    this.musicStep = 0;
    this.musicTimer = 0;
  }

  public getMusicTrack(): number {
    return this.musicTrack;
  }

  private applyMix(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const m = this.enabled ? (this.mix.master / 100) * 0.42 : 0;
    this.masterGain.gain.setTargetAtTime(m, now, 0.06);
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.mix.music / 100, now, 0.06);
    }
    if (this.effectsGain) {
      this.effectsGain.gain.setTargetAtTime(this.mix.effects / 100, now, 0.06);
    }
    if (this.envGain) {
      this.envGain.gain.setTargetAtTime(this.mix.environment / 100, now, 0.06);
    }
  }

  public update(
    dt: number,
    inVehicle: boolean,
    speedMs: number,
    throttle: boolean,
    isRaining: boolean,
    isMovingOnFoot: boolean,
    isSprinting: boolean,
    basePitchHz = 52,
    sirenKind: 'none' | 'police' | 'ambulance' | 'fire' = 'none'
  ): void {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    this.screechCooldown = Math.max(0, this.screechCooldown - dt);

    if (this.engineGain && this.engineOsc && this.engineSubOsc && this.engineFilter) {
      if (inVehicle) {
        const rpmRatio = Math.min(1, Math.abs(speedMs) / 52);
        const freq = basePitchHz + rpmRatio * (basePitchHz * 1.85) + (throttle ? 12 : 0);
        this.engineOsc.frequency.setTargetAtTime(freq, now, 0.07);
        this.engineSubOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.07);
        this.engineFilter.frequency.setTargetAtTime(160 + rpmRatio * 560, now, 0.08);
        this.engineGain.gain.setTargetAtTime(
          0.095 + (throttle ? 0.07 : 0.01),
          now,
          0.08
        );
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.1);
      }
    }

    // Siren update
    if (this.sirenGain && this.sirenOsc) {
      if (sirenKind !== 'none') {
        this.sirenTimer += dt;
        let freq = 660;
        if (sirenKind === 'police') {
          freq = 640 + Math.sin(this.sirenTimer * 6.5) * 260;
        } else if (sirenKind === 'ambulance') {
          freq = Math.floor(this.sirenTimer * 2.4) % 2 === 0 ? 780 : 590;
        } else {
          freq = 510 + Math.sin(this.sirenTimer * 3.8) * 190;
        }
        this.sirenOsc.frequency.setTargetAtTime(freq, now, 0.04);
        this.sirenGain.gain.setTargetAtTime(0.065, now, 0.06);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(isRaining ? 0.15 : 0, now, 0.3);
    }

    if (!inVehicle && isMovingOnFoot) {
      this.stepTimer -= dt * (isSprinting ? 1.55 : 1.0);
      if (this.stepTimer <= 0) {
        this.playFootstep();
        this.stepTimer = 0.42;
      }
    } else {
      this.stepTimer = 0.08;
    }

    // Ambient synth music player
    if (this.musicTrack > 0 && this.mix.music > 2) {
      this.musicTimer -= dt;
      if (this.musicTimer <= 0) {
        this.playMusicNote();
        this.musicTimer = this.musicTrack === 4 ? 0.36 : 0.55;
      }
    }
  }

  private playMusicNote(): void {
    if (!this.ctx || !this.musicGain || !this.enabled) return;
    const scales: Record<number, number[]> = {
      1: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // Ayodhya Dawn (Pentatonic)
      2: [220.0, 261.63, 311.13, 349.23, 392.0, 440.0], // Lucknow Lo-Fi
      3: [246.94, 293.66, 369.99, 440.0, 493.88, 587.33], // Saryu Evening
      4: [196.0, 246.94, 293.66, 329.63, 392.0, 493.88], // Highway Pulse
    };
    const notes = scales[this.musicTrack] || scales[1];
    const freq = notes[(this.musicStep * 3 + (this.musicStep % 2)) % notes.length];
    this.musicStep++;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = this.musicTrack === 4 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  public playFootstep(): void {
    if (!this.ctx || !this.effectsGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.effectsGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playHorn(): void {
    if (!this.ctx || !this.effectsGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(340, now);
    osc2.frequency.setValueAtTime(425, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.setValueAtTime(0.12, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.effectsGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.36);
    osc2.stop(now + 0.36);
  }

  public playTireScreech(intensity = 0.6): void {
    if (!this.ctx || !this.effectsGain || !this.enabled || this.screechCooldown > 0) return;
    this.screechCooldown = 0.25;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980 + Math.random() * 140, now);
    osc.frequency.linearRampToValueAtTime(860, now + 0.16);
    gain.gain.setValueAtTime(0.035 * Math.min(1, intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.effectsGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playCrash(intensity = 0.7): void {
    if (!this.ctx || !this.effectsGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    gain.gain.setValueAtTime(0.18 * Math.min(1, intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.effectsGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playDoorChime(): void {
    if (!this.ctx || !this.effectsGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      if (!this.ctx || !this.effectsGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.1, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(this.effectsGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.24);
    });
  }

  public playMissionChime(success = true): void {
    if (!this.ctx || !this.effectsGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = success ? [523.25, 659.25, 783.99, 1046.5] : [349.23, 293.66];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.effectsGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(this.effectsGain);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
