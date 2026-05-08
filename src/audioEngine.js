/* ══════════════════════════════════════════
   AI MUSE — WEB AUDIO ENGINE
   Plays melody, bass, chords, drums
   using the browser's built-in Web Audio API
══════════════════════════════════════════ */

const NOTE_FREQ = {
  "C2":65.41,"D2":73.42,"Eb2":77.78,"E2":82.41,"F2":87.31,"F#2":92.50,
  "G2":98.00,"Ab2":103.83,"A2":110.00,"Bb2":116.54,"B2":123.47,
  "C3":130.81,"D3":146.83,"Eb3":155.56,"E3":164.81,"F3":174.61,"F#3":185.00,
  "G3":196.00,"Ab3":207.65,"A3":220.00,"Bb3":233.08,"B3":246.94,
  "C4":261.63,"C#4":277.18,"D4":293.66,"Eb4":311.13,"E4":329.63,"F4":349.23,
  "F#4":369.99,"G4":392.00,"Ab4":415.30,"A4":440.00,"Bb4":466.16,"B4":493.88,
  "C5":523.25,"C#5":554.37,"D5":587.33,"Eb5":622.25,"E5":659.25,"F5":698.46,
  "F#5":739.99,"G5":783.99,"Ab5":830.61,"A5":880.00,"B5":987.77,
};

const CHORD_NOTES = {
  "Cmaj7":["C4","E4","G4","B4"],"Am7":["A3","C4","E4","G4"],
  "Fmaj7":["F3","A3","C4","E4"],"G7":["G3","B3","D4","F4"],
  "Gmaj7":["G3","B3","D4","F#4"],"Em7":["E3","G3","B3","D4"],
  "Dmaj7":["D3","F#3","A3","C#4"],"Bm7":["B2","D3","F#3","A3"],
  "Amaj7":["A2","C#3","E3","G#3"],"F#m7":["F#2","A2","C#3","E3"],
  "Dm7":["D3","F3","A3","C4"],"Bbmaj7":["Bb2","D3","F3","A3"],
  "Cm7":["C3","Eb3","G3","Bb3"],"Abmaj7":["Ab2","C3","Eb3","G3"],
  "Ebmaj7":["Eb3","G3","Bb3","D4"],"Bb7":["Bb2","D3","F3","Ab3"],
  "Gm7":["G2","Bb2","D3","F3"],"Fm7":["F2","Ab2","C3","Eb3"],
  "A7":["A2","C#3","E3","G3"],"D7":["D3","F#3","A3","C4"],
  "E7":["E3","G#3","B3","D4"],"B7":["B2","D#3","F#3","A3"],
  "C9":["C3","E3","G3","Bb3"],"G9":["G2","B2","D3","F3"],
  "Cmaj9":["C4","E4","G4","B4"],"Am9":["A3","C4","E4","G4"],
  "Gmaj9":["G3","B3","D4","F#4"],"Dmaj9":["D3","F#3","A3","C#4"],
  "Amaj9":["A2","C#3","E3","G#3"],"Em9":["E3","G3","B3","D4"],
  "Bm9":["B2","D3","F#3","A3"],"Dm9":["D3","F3","A3","C4"],
  "Cm9":["C3","Eb3","G3","Bb3"],
};

function getFreq(note) {
  if (NOTE_FREQ[note]) return NOTE_FREQ[note];
  // strip octave and try to find
  const base = note.replace(/\d/g, "");
  const oct  = parseInt(note.match(/\d/)?.[0] || "4");
  const c4base = {"C":261.63,"C#":277.18,"D":293.66,"Eb":311.13,"E":329.63,
    "F":349.23,"F#":369.99,"G":392.00,"Ab":415.30,"A":440.00,"Bb":466.16,"B":493.88};
  const f = c4base[base];
  if (!f) return 261.63;
  return f * Math.pow(2, oct - 4);
}

/* ── Oscillator types per genre ── */
const GENRE_SYNTH = {
  "Lo-fi Hip Hop":   { melody:"sine",   bass:"triangle", pad:"sine"    },
  "Ambient":         { melody:"sine",   bass:"sine",     pad:"sine"    },
  "Electronic":      { melody:"sawtooth",bass:"sawtooth",pad:"square"  },
  "Jazz":            { melody:"triangle",bass:"triangle",pad:"sine"    },
  "Cinematic":       { melody:"sine",   bass:"sine",     pad:"sine"    },
  "Acoustic Folk":   { melody:"triangle",bass:"triangle",pad:"sine"    },
  "Synthwave":       { melody:"sawtooth",bass:"sawtooth",pad:"sawtooth"},
  "Tropical House":  { melody:"sine",   bass:"sine",     pad:"sine"    },
  "Classical":       { melody:"sine",   bass:"triangle", pad:"sine"    },
  "R&B":             { melody:"sine",   bass:"triangle", pad:"sine"    },
  "Reggae":          { melody:"triangle",bass:"triangle",pad:"sine"    },
  "Metal":           { melody:"sawtooth",bass:"sawtooth",pad:"sawtooth"},
};

export class MusicEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.scheduledNodes = [];
    this.loopTimeout = null;
    this.currentBeat = 0;
    this.track = null;
  }

  _initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.7;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  /* ── Drum synthesis ── */
  _kick(when) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(1.2, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.4);
    g.connect(this.masterGain);

    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(150, when);
    osc.frequency.exponentialRampToValueAtTime(40, when + 0.3);
    osc.connect(g);
    osc.start(when); osc.stop(when + 0.4);
    this.scheduledNodes.push(osc);
  }

  _snare(when) {
    const ctx = this.ctx;
    // noise burst
    const bufSize = ctx.sampleRate * 0.15;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filt = ctx.createBiquadFilter();
    filt.type = "highpass"; filt.frequency.value = 1000;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.6, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.15);

    src.connect(filt); filt.connect(g); g.connect(this.masterGain);
    src.start(when); src.stop(when + 0.2);
    this.scheduledNodes.push(src);
  }

  _hihat(when, open = false) {
    const ctx = this.ctx;
    const bufSize = ctx.sampleRate * (open ? 0.3 : 0.05);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filt = ctx.createBiquadFilter();
    filt.type = "highpass"; filt.frequency.value = 7000;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.25, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + (open ? 0.25 : 0.04));

    src.connect(filt); filt.connect(g); g.connect(this.masterGain);
    src.start(when); src.stop(when + (open ? 0.35 : 0.08));
    this.scheduledNodes.push(src);
  }

  /* ── Note synthesis ── */
  _playNote(freq, when, duration, type = "sine", gainVal = 0.3, attack = 0.02, release = 0.1) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g   = ctx.createGain();

    osc.type = type;
    osc.frequency.value = freq;

    // slight detune for warmth
    osc.detune.value = (Math.random() - 0.5) * 8;

    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(gainVal, when + attack);
    g.gain.setValueAtTime(gainVal, when + duration - release);
    g.gain.exponentialRampToValueAtTime(0.001, when + duration);

    osc.connect(g); g.connect(this.masterGain);
    osc.start(when); osc.stop(when + duration + 0.05);
    this.scheduledNodes.push(osc);
  }

  _playChord(chordName, when, duration, type = "sine") {
    const notes = CHORD_NOTES[chordName];
    if (!notes) return;
    notes.forEach(n => {
      const f = getFreq(n);
      if (f) this._playNote(f, when, duration, type, 0.12, 0.05, 0.2);
    });
  }

  /* ── Main loop ── */
  _scheduleBar(startTime, barDuration) {
    if (!this.track || !this.isPlaying) return;

    const { bpm, sheetNotes, chordProgression, genre } = this.track;
    const beatDur = 60 / bpm;
    const synth = GENRE_SYNTH[genre] || { melody: "sine", bass: "triangle", pad: "sine" };
    const beats = 8; // 8 beats per bar
    const stepDur = barDuration / beats;

    // ── Drums ──
    const rhythmPattern = sheetNotes?.rhythm || ["kick","hihat","snare","hihat","kick","kick","snare","hihat"];
    for (let i = 0; i < beats; i++) {
      const t = startTime + i * stepDur;
      const hit = rhythmPattern[i % rhythmPattern.length];
      if (hit === "kick")  this._kick(t);
      if (hit === "snare") this._snare(t);
      if (hit === "hihat") this._hihat(t);
      // add extra hihat on offbeats for groove
      if (i % 2 === 1) this._hihat(t + stepDur * 0.5, false);
    }

    // ── Melody ──
    const melodyNotes = sheetNotes?.melody || [];
    if (melodyNotes.length > 0) {
      for (let i = 0; i < beats; i++) {
        const note = melodyNotes[i % melodyNotes.length];
        const freq = getFreq(note);
        if (freq) {
          const t = startTime + i * stepDur;
          this._playNote(freq, t, stepDur * 0.75, synth.melody, 0.28, 0.02, 0.12);
        }
      }
    }

    // ── Bass ──
    const bassNotes = sheetNotes?.bass || [];
    if (bassNotes.length > 0) {
      for (let i = 0; i < 4; i++) {
        const note = bassNotes[i % bassNotes.length];
        const freq = getFreq(note);
        if (freq) {
          const t = startTime + i * stepDur * 2;
          this._playNote(freq, t, stepDur * 1.8, synth.bass, 0.35, 0.01, 0.15);
        }
      }
    }

    // ── Chord pads ──
    if (chordProgression && chordProgression.length > 0) {
      const chordCount = Math.min(chordProgression.length, 2);
      const chordDur = barDuration / chordCount;
      for (let i = 0; i < chordCount; i++) {
        const chord = chordProgression[i % chordProgression.length];
        this._playChord(chord, startTime + i * chordDur, chordDur * 0.9, synth.pad);
      }
    }
  }

  play(track) {
    this._initCtx();
    this.stop();
    this.track = track;
    this.isPlaying = true;

    const bpm = track.bpm || 90;
    const beatsPerBar = 8;
    const barDuration = (60 / bpm) * beatsPerBar;

    const loop = () => {
      if (!this.isPlaying) return;
      const now = this.ctx.currentTime;
      this._scheduleBar(now + 0.05, barDuration);
      this.loopTimeout = setTimeout(loop, (barDuration - 0.1) * 1000);
    };
    loop();
  }

  stop() {
    this.isPlaying = false;
    if (this.loopTimeout) clearTimeout(this.loopTimeout);
    this.scheduledNodes.forEach(n => { try { n.stop(); } catch {} });
    this.scheduledNodes = [];
  }

  setVolume(v) {
    if (this.masterGain) this.masterGain.gain.value = v;
  }

  destroy() {
    this.stop();
    if (this.ctx) { this.ctx.close(); this.ctx = null; }
  }
}
