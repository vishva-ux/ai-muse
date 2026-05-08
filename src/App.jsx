import { useState, useRef, useEffect, useCallback } from "react";
import { MusicEngine } from "./audioEngine.js";

const GENRES     = ["Lo-fi Hip Hop","Ambient","Electronic","Jazz","Cinematic","Acoustic Folk","Synthwave","Tropical House","Classical","R&B","Reggae","Metal"];
const MOODS      = ["Chill","Energetic","Melancholic","Uplifting","Mysterious","Romantic","Intense","Dreamy","Dark","Playful"];
const TEMPOS     = ["Slow (60-80 BPM)","Mid (80-110 BPM)","Fast (110-140 BPM)","Very Fast (140+ BPM)"];
const INSTRUMENTS= ["Piano","Guitar","Synthesizer","Drums","Bass","Strings","Flute","Trumpet","Violin","Saxophone"];
const NOTE_COLORS= ["#7c6af7","#a78bfa","#34d399","#f472b6","#60a5fa","#fbbf24","#f87171","#a3e635","#38bdf8","#fb923c"];

const SCALE_NOTES = {
  "C Major": ["C4","D4","E4","F4","G4","A4","B4","C5","E5","G5"],
  "G Major": ["G3","A3","B3","C4","D4","E4","F#4","G4","B4","D5"],
  "D Major": ["D4","E4","F#4","G4","A4","B4","C#5","D5"],
  "A Major": ["A3","B3","C#4","D4","E4","F#4","G#4","A4"],
  "F Major": ["F3","G3","A3","Bb3","C4","D4","E4","F4"],
  "A Minor": ["A3","B3","C4","D4","E4","F4","G4","A4","C5","E5"],
  "E Minor": ["E3","F#3","G3","A3","B3","C4","D4","E4","G4","B4"],
  "D Minor": ["D4","E4","F4","G4","A4","Bb4","C5","D5"],
  "B Minor": ["B3","C#4","D4","E4","F#4","G4","A4","B4"],
  "C Minor": ["C4","D4","Eb4","F4","G4","Ab4","Bb4","C5"],
};

const BASS_NOTES = {
  "C Major": ["C2","G2","A2","F2","E2","D2"],
  "G Major": ["G2","D2","E2","C2","B2","A2"],
  "D Major": ["D2","A2","B2","G2","F#2","E2"],
  "A Major": ["A2","E2","F#2","D2","C#2","B2"],
  "F Major": ["F2","C2","D2","Bb2","A2","G2"],
  "A Minor": ["A2","E2","F2","C2","G2","D2"],
  "E Minor": ["E2","B2","C2","G2","D2","A2"],
  "D Minor": ["D2","A2","Bb2","F2","C2","G2"],
  "B Minor": ["B2","F#2","G2","D2","A2","E2"],
  "C Minor": ["C2","G2","Ab2","Eb2","Bb2","F2"],
};

const CHORD_MAPS = {
  "C Major":  ["Cmaj7","Am7","Fmaj7","G7","Em7","Dm7"],
  "G Major":  ["Gmaj7","Em7","Cmaj7","G7","Bm7","Am7"],
  "D Major":  ["Dmaj7","Bm7","Gmaj7","A7","F#m7","Em7"],
  "A Major":  ["Amaj7","F#m7","Dmaj7","E7","C#m7","Bm7"],
  "F Major":  ["Fmaj7","Dm7","Bbmaj7","C7","Am7","Gm7"],
  "A Minor":  ["Am7","Fmaj7","Cmaj7","G7","Em7","Dm7"],
  "E Minor":  ["Em7","Cmaj7","Gmaj7","D7","Bm7","Am7"],
  "D Minor":  ["Dm7","Bbmaj7","Fmaj7","C7","Am7","Gm7"],
  "B Minor":  ["Bm7","Gmaj7","Dmaj7","A7","F#m7","Em7"],
  "C Minor":  ["Cm7","Abmaj7","Ebmaj7","Bb7","Gm7","Fm7"],
};

const GENRE_CHORD_COUNTS = {
  "Lo-fi Hip Hop":4,"Ambient":3,"Electronic":4,"Jazz":6,
  "Cinematic":5,"Acoustic Folk":4,"Synthwave":4,"Tropical House":4,
  "Classical":5,"R&B":6,"Reggae":4,"Metal":4,
};

const GENRE_STRUCTURES = {
  "Lo-fi Hip Hop":  "Intro 4 bars → Loop A 8 bars → Loop B 8 bars → Loop A 8 bars → Outro 4 bars",
  "Ambient":        "Pad In 8 bars → Layer 1 16 bars → Layer 2 16 bars → Fade 8 bars",
  "Electronic":     "Intro 4 bars → Build 8 bars → Drop 16 bars → Break 8 bars → Drop 16 bars → Outro 4 bars",
  "Jazz":           "Head 8 bars → Verse 8 bars → Chorus 8 bars → Solo 16 bars → Head 8 bars",
  "Cinematic":      "Intro 8 bars → Act I 16 bars → Climax 16 bars → Resolution 8 bars → Outro 8 bars",
  "Acoustic Folk":  "Intro 4 bars → Verse 16 bars → Chorus 8 bars → Verse 16 bars → Chorus 8 bars → Outro 4 bars",
  "Synthwave":      "Intro 8 bars → Verse 16 bars → Chorus 8 bars → Bridge 8 bars → Chorus 8 bars → Outro 4 bars",
  "Tropical House": "Intro 8 bars → Verse 16 bars → Drop 16 bars → Verse 16 bars → Drop 16 bars → Outro 8 bars",
  "Classical":      "Exposition 16 bars → Development 24 bars → Recapitulation 16 bars → Coda 8 bars",
  "R&B":            "Intro 4 bars → Verse 16 bars → Pre-Chorus 8 bars → Chorus 8 bars → Bridge 8 bars → Outro 4 bars",
  "Reggae":         "Intro 4 bars → Verse 16 bars → Chorus 8 bars → Dub 8 bars → Outro 4 bars",
  "Metal":          "Intro 4 bars → Riff A 8 bars → Verse 16 bars → Chorus 8 bars → Solo 8 bars → Outro 4 bars",
};

const GENRE_BPM = {
  "Lo-fi Hip Hop":{slow:72,mid:87,fast:100,vfast:115},
  "Ambient":      {slow:60,mid:72,fast:85, vfast:95},
  "Electronic":   {slow:115,mid:128,fast:138,vfast:150},
  "Jazz":         {slow:72,mid:96,fast:120,vfast:140},
  "Cinematic":    {slow:65,mid:88,fast:110,vfast:130},
  "Acoustic Folk":{slow:72,mid:92,fast:112,vfast:130},
  "Synthwave":    {slow:90,mid:108,fast:125,vfast:140},
  "Tropical House":{slow:95,mid:112,fast:125,vfast:140},
  "Classical":    {slow:60,mid:80,fast:112,vfast:132},
  "R&B":          {slow:65,mid:90,fast:108,vfast:125},
  "Reggae":       {slow:65,mid:80,fast:95, vfast:110},
  "Metal":        {slow:120,mid:145,fast:165,vfast:185},
};

const GENRE_TITLES = {
  "Lo-fi Hip Hop": ["Midnight Coffee","Rainy Study Session","Sunday Morning Haze","Late Night Thoughts","Dusty Tape Loops","Nostalgic Drift","Sleepy Afternoon","Café Window Rain"],
  "Ambient":       ["Floating in Silence","Crystal Fog","Infinite Horizon","Still Waters","Breathing Light","Open Sky","Deep Space Pulse","Quiet Shore"],
  "Electronic":    ["Neural Drive","Digital Pulse","Neon Cascade","Circuit Surge","Voltage Drop","Frequency Shift","Data Storm","Synthetic Rush"],
  "Jazz":          ["Blue Corner Lounge","After Hours Groove","Smoke & Keys","Velvet Underground","Midnight Sax","Cool Breeze","Uptown Standard","Bossa Nova Nights"],
  "Cinematic":     ["Rise of the Fallen","Last Light","The Final Chapter","Echoes of War","Dawn of Heroes","The Long Road","Silent Redemption","Into the Unknown"],
  "Acoustic Folk": ["Old Country Road","River Stones","Wandering Soul","Autumn Leaves Fall","Simple Life","Barefoot Journey","Mountain Echo","Firelight Songs"],
  "Synthwave":     ["Neon Highway","Drive Into Sunset","Electric Dreams","Chrome Horizon","Night Runner","Laser Grid","Retrowave City","Arcade Ghost"],
  "Tropical House":["Golden Shore","Island Summer","Coconut Breeze","Sunrise Cove","Azure Waves","Tropic Glow","Palm Shadow","Ocean Drift"],
  "Classical":     ["Morning Sonata","Elegy in G","Moonlight Dance","Grand Overture","Quiet Waltz","Nocturne No. 3","Spring Concerto","Pastoral Scene"],
  "R&B":           ["Silky Smooth","Late Night Feelings","Soul on Fire","Velvet Touch","Midnight Groove","Satin Dreams","Deep Feelings","Sweet Surrender"],
  "Reggae":        ["Island Vibration","One Love Rhythm","Sunset Skank","Positive Vibes","Irie Morning","Natural Mystic","Kingston Soul","Roots & Culture"],
  "Metal":         ["Iron Storm","Shattered World","Rising Chaos","Blood & Thunder","Steel Tempest","Void Walker","Dark Horizon","Reign of Fire"],
};

const MOOD_DESC = {
  "Chill":      "A laid-back groove that wraps around you like a warm blanket on a quiet evening.",
  "Energetic":  "A high-voltage burst of energy that pushes you forward with driving rhythms and punchy beats.",
  "Melancholic":"Bittersweet melodies drift through the air, evoking memories of moments long past.",
  "Uplifting":  "Soaring harmonies rise like sunlight breaking through morning clouds.",
  "Mysterious": "Dark, shifting textures create an atmosphere of intrigue and hidden depths.",
  "Romantic":   "Warm, intimate tones paint a picture of closeness and tender connection.",
  "Intense":    "A relentless, powerful force drives this track forward without apology.",
  "Dreamy":     "Hazy, ethereal textures blur the line between sleep and waking.",
  "Dark":       "Heavy shadows and minor-key tension create an unsettling, gripping atmosphere.",
  "Playful":    "Light, bouncy rhythms skip along with a carefree, joyful energy.",
};

const PRODUCTION_TIPS = {
  "Lo-fi Hip Hop": "Add vinyl crackle and use a low-pass filter around 8kHz for authentic warmth.",
  "Ambient":       "Use heavy reverb with long tails (5–10s decay) and automate filter sweeps.",
  "Electronic":    "Sidechain compress the bass to the kick drum for a punchy pump effect.",
  "Jazz":          "Add subtle tape saturation and a slight room reverb to warm up keys and horns.",
  "Cinematic":     "Layer strings with a sub-bass pad; use automation to build toward the climax.",
  "Acoustic Folk": "Add a small-room reverb and slight chorus on guitar for natural warmth.",
  "Synthwave":     "Use gated reverb on snares and analog-style chorus on lead synths.",
  "Tropical House":"Use pitched-down vocal chops as melody and keep mid-range clean and bright.",
  "Classical":     "Prioritize dynamic contrast between forte and piano; use hall reverb.",
  "R&B":           "Layer sub-bass with mid-bass for fullness; add subtle pitch smoothing on top.",
  "Reggae":        "Emphasize the offbeat skank guitar, keep bass warm and prominent.",
  "Metal":         "Double-track rhythm guitars panned hard L/R; boost high-mids on lead.",
};

const DRUM_PATTERNS = {
  "Lo-fi Hip Hop": ["kick","hihat","snare","hihat","kick","hihat","snare","hihat"],
  "Electronic":    ["kick","hihat","snare","hihat","kick","kick","snare","hihat"],
  "Jazz":          ["hihat","hihat","snare","hihat","kick","hihat","snare","hihat"],
  "Reggae":        ["hihat","kick","snare","hihat","hihat","kick","snare","kick"],
  "Metal":         ["kick","kick","snare","kick","kick","snare","kick","snare"],
  "Tropical House":["kick","hihat","hihat","snare","kick","hihat","hihat","snare"],
  "default":       ["kick","hihat","snare","hihat","kick","hihat","snare","hihat"],
};

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function pickN(arr, n) { return [...arr].sort(() => Math.random() - 0.5).slice(0, Math.min(n, arr.length)); }

function getBPM(genre, tempo) {
  const m = GENRE_BPM[genre] || { slow:80, mid:100, fast:120, vfast:145 };
  if (tempo.includes("60-80"))  return m.slow + Math.floor(Math.random() * 6);
  if (tempo.includes("80-110")) return m.mid  + Math.floor(Math.random() * 8);
  if (tempo.includes("110-140"))return m.fast + Math.floor(Math.random() * 8);
  return m.vfast + Math.floor(Math.random() * 12);
}

function generateTrack(genre, mood, tempo, instruments, musicalKey) {
  const scale  = SCALE_NOTES[musicalKey] || SCALE_NOTES["C Major"];
  const bass   = BASS_NOTES[musicalKey]  || BASS_NOTES["C Major"];
  const chords = CHORD_MAPS[musicalKey]  || CHORD_MAPS["C Major"];
  const bpm    = getBPM(genre, tempo);
  const chordProgression = pickN(chords, GENRE_CHORD_COUNTS[genre] || 4);
  const rhythm = DRUM_PATTERNS[genre] || DRUM_PATTERNS["default"];

  // melodic contour: gentle sine-wave shape through scale
  const melody = Array.from({ length: 12 }, (_, i) => {
    const idx = Math.floor(Math.sin(i * 0.8) * 2.5 + Math.random() * 2 + 3);
    return scale[Math.max(0, Math.min(idx, scale.length - 1))];
  });

  const harmony = Array.from({ length: 8 }, () => pick(scale.slice(0, 5)));
  const bassLine = Array.from({ length: 8 }, (_, i) => bass[i % bass.length]);

  return {
    title: pick(GENRE_TITLES[genre] || ["Untitled"]),
    description: MOOD_DESC[mood] || "",
    bpm,
    key: musicalKey,
    structure: GENRE_STRUCTURES[genre] || "Intro → Main → Outro",
    chordProgression,
    sheetNotes: { melody, harmony, bass: bassLine, rhythm },
    productionNotes: PRODUCTION_TIPS[genre] || "",
    genre, mood, tempo, instruments,
    createdAt: new Date().toLocaleTimeString(),
  };
}

/* ── Waveform ── */
function Waveform({ isPlaying }) {
  const ref  = useRef(null);
  const anim = useRef(null);
  const t    = useRef(0);

  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d");
    const W = c.width, H = c.height;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const bars = 60, bw = W / bars - 1;
      for (let i = 0; i < bars; i++) {
        const phase = (i / bars) * Math.PI * 4 + t.current;
        const h = isPlaying
          ? (Math.sin(phase) * 0.4 + Math.sin(phase * 1.7) * 0.3 + Math.random() * 0.3) * H * 0.45
          : H * 0.04 + Math.sin(i * 0.4) * H * 0.02;
        const x = i * (bw + 1), y = (H - Math.abs(h)) / 2;
        const grad = ctx.createLinearGradient(x, y, x, y + Math.abs(h));
        grad.addColorStop(0, isPlaying ? "#7c6af7" : "#2d2b45");
        grad.addColorStop(1, isPlaying ? "#f472b6" : "#1e1c30");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.roundRect(x, y, bw, Math.abs(h), 2); ctx.fill();
      }
      if (isPlaying) t.current += 0.07;
      anim.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(anim.current);
  }, [isPlaying]);

  return <canvas ref={ref} width={680} height={72} style={{ width: "100%", height: "72px", borderRadius: "8px", display: "block" }} />;
}

/* ── Sheet notes row ── */
function SheetRow({ label, notes }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
      <span style={{ fontSize: "11px", color: "var(--text3)", minWidth: "68px", paddingTop: "3px", fontFamily: "var(--mono)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", flex: 1 }}>
        {notes.map((n, i) => (
          <span key={i} style={{
            fontSize: "12px", padding: "2px 8px", borderRadius: "6px",
            fontFamily: "var(--mono)", fontWeight: "600",
            background: `${NOTE_COLORS[i % NOTE_COLORS.length]}18`,
            color: NOTE_COLORS[i % NOTE_COLORS.length],
            border: `1px solid ${NOTE_COLORS[i % NOTE_COLORS.length]}35`,
          }}>{n}</span>
        ))}
      </div>
    </div>
  );
}

/* ── Track card ── */
function TrackCard({ track, index, isActive, isPlaying, onPlay, onDelete, volume, onVolume }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div style={{
      background: isActive ? "rgba(124,106,247,0.07)" : "var(--bg2)",
      border: isActive ? "1px solid rgba(124,106,247,0.4)" : "1px solid var(--border)",
      borderRadius: "14px", overflow: "hidden", transition: "all 0.3s ease",
      animation: "fadeIn 0.4s ease",
    }}>
      <div style={{ padding: "16px 18px" }}>
        {/* Title row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px", flexWrap: "wrap" }}>
              <p style={{ margin: 0, fontWeight: "700", fontSize: "15px", color: "var(--text)" }}>{track.title}</p>
              <span style={{ fontSize: "10px", padding: "2px 7px", borderRadius: "8px", background: "rgba(52,211,153,0.12)", color: "var(--green)", border: "1px solid rgba(52,211,153,0.25)", flexShrink: 0 }}>CC0</span>
            </div>
            <p style={{ margin: 0, fontSize: "12px", color: "var(--text2)" }}>
              {track.genre} · {track.mood} · {track.key} · {track.bpm} BPM
            </p>
          </div>
          <div style={{ display: "flex", gap: "6px", marginLeft: "12px", flexShrink: 0 }}>
            <button onClick={() => onPlay(index)} style={{
              padding: "6px 16px", borderRadius: "20px", fontSize: "13px", fontWeight: "600",
              background: isActive && isPlaying ? "rgba(124,106,247,0.25)" : "linear-gradient(135deg,#7c6af7,#a78bfa)",
              border: "none", color: "#fff", cursor: "pointer", transition: "all 0.2s",
              boxShadow: isActive && isPlaying ? "none" : "0 2px 12px rgba(124,106,247,0.3)",
            }}>{isActive && isPlaying ? "⏸ Stop" : "▶ Play"}</button>
            <button onClick={() => setExpanded(p => !p)} style={{ padding: "6px 10px", borderRadius: "20px", fontSize: "12px", background: "transparent", border: "1px solid var(--border)", color: "var(--text3)", cursor: "pointer" }}>
              {expanded ? "▲" : "▼"}
            </button>
            <button onClick={() => onDelete(index)} style={{ padding: "6px 10px", borderRadius: "20px", fontSize: "12px", background: "transparent", border: "1px solid var(--border)", color: "var(--text3)", cursor: "pointer" }}>✕</button>
          </div>
        </div>

        {/* Waveform + volume when active */}
        {isActive && (
          <>
            <div style={{ marginBottom: "10px" }}><Waveform isPlaying={isPlaying} /></div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
              <span style={{ fontSize: "13px" }}>🔊</span>
              <input type="range" min="0" max="1" step="0.01" value={volume}
                onChange={e => onVolume(parseFloat(e.target.value))}
                style={{ flex: 1, accentColor: "var(--accent)", cursor: "pointer" }} />
              <span style={{ fontSize: "11px", color: "var(--text3)", minWidth: "32px" }}>{Math.round(volume * 100)}%</span>
            </div>
          </>
        )}

        {/* Instrument chips */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginBottom: "8px" }}>
          {track.instruments?.map(ins => (
            <span key={ins} style={{ fontSize: "11px", padding: "2px 8px", borderRadius: "8px", background: "rgba(124,106,247,0.1)", color: "var(--accent2)", border: "1px solid rgba(124,106,247,0.25)" }}>{ins}</span>
          ))}
        </div>

        {track.description && <p style={{ margin: 0, fontSize: "12px", color: "var(--text2)", lineHeight: "1.65" }}>{track.description}</p>}
      </div>

      {/* Expanded sheet notes */}
      {expanded && (
        <div style={{ borderTop: "1px solid var(--border)", padding: "16px 18px", background: "rgba(0,0,0,0.25)" }}>
          <p style={{ margin: "0 0 12px", fontSize: "11px", fontWeight: "700", color: "var(--text3)", letterSpacing: "0.07em", textTransform: "uppercase" }}>Sheet Notes</p>
          {track.sheetNotes?.melody  && <SheetRow label="Melody"  notes={track.sheetNotes.melody} />}
          {track.sheetNotes?.harmony && <SheetRow label="Harmony" notes={track.sheetNotes.harmony} />}
          {track.sheetNotes?.bass    && <SheetRow label="Bass"    notes={track.sheetNotes.bass} />}
          {track.sheetNotes?.rhythm  && <SheetRow label="Rhythm"  notes={track.sheetNotes.rhythm} />}

          {track.chordProgression && (
            <div style={{ marginTop: "16px" }}>
              <p style={{ margin: "0 0 8px", fontSize: "11px", fontWeight: "700", color: "var(--text3)", letterSpacing: "0.07em", textTransform: "uppercase" }}>Chord Progression</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {track.chordProgression.map((ch, i) => (
                  <span key={i} style={{ fontSize: "14px", padding: "5px 14px", borderRadius: "8px", fontFamily: "var(--mono)", fontWeight: "700", background: "rgba(244,114,182,0.1)", color: "var(--pink)", border: "1px solid rgba(244,114,182,0.3)" }}>{ch}</span>
                ))}
              </div>
            </div>
          )}

          {track.structure && (
            <p style={{ margin: "14px 0 0", fontSize: "11px", color: "var(--text3)", lineHeight: "1.7" }}>
              <span style={{ color: "var(--text2)", fontWeight: "600" }}>Structure: </span>{track.structure}
            </p>
          )}

          {track.productionNotes && (
            <div style={{ marginTop: "12px", padding: "10px 14px", borderRadius: "8px", background: "rgba(124,106,247,0.07)", border: "1px solid rgba(124,106,247,0.2)" }}>
              <p style={{ margin: 0, fontSize: "12px", color: "var(--accent2)", lineHeight: "1.6" }}>💡 {track.productionNotes}</p>
            </div>
          )}
          <p style={{ margin: "10px 0 0", fontSize: "11px", color: "var(--text3)" }}>Generated at {track.createdAt}</p>
        </div>
      )}
    </div>
  );
}

/* ── Chip button ── */
function Chip({ label, active, onClick, ac = "#a78bfa", ab = "rgba(124,106,247,0.12)", abr = "rgba(124,106,247,0.4)" }) {
  return (
    <button onClick={onClick} style={{
      padding: "6px 14px", borderRadius: "20px", fontSize: "13px", cursor: "pointer", transition: "all 0.15s",
      border: active ? `1px solid ${abr}` : "1px solid var(--border2)",
      background: active ? ab : "transparent",
      color: active ? ac : "var(--text2)",
    }}>{label}</button>
  );
}

/* ══════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════ */
export default function App() {
  const [genre, setGenre]    = useState("Lo-fi Hip Hop");
  const [mood, setMood]      = useState("Chill");
  const [tempo, setTempo]    = useState("Mid (80-110 BPM)");
  const [musicalKey, setKey] = useState("C Major");
  const [instruments, setIns]= useState(["Piano", "Bass"]);
  const [tracks, setTracks]  = useState(() => { try { return JSON.parse(localStorage.getItem("aimuse_audio_tracks") || "[]"); } catch { return []; } });
  const [generating, setGen] = useState(false);
  const [playing, setPlaying]= useState(false);
  const [activeTrack, setAct]= useState(null);
  const [volume, setVolume]  = useState(0.7);
  const [particles, setParts]= useState([]);
  const [tab, setTab]        = useState("create");

  const engineRef = useRef(null);
  const KEYS = Object.keys(SCALE_NOTES);

  // Init audio engine once
  useEffect(() => {
    engineRef.current = new MusicEngine();
    return () => engineRef.current?.destroy();
  }, []);

  // Persist tracks
  useEffect(() => {
    localStorage.setItem("aimuse_audio_tracks", JSON.stringify(tracks));
  }, [tracks]);

  const toggleIns = ins => setIns(p => p.includes(ins) ? p.filter(i => i !== ins) : [...p, ins]);

  const spawnParticles = () => {
    const symbols = ["C4","E4","G4","A4","♪","♫","♬","♩","D5","F5","B3","G3"];
    setParts(Array.from({ length: 12 }, (_, i) => ({
      id: Date.now() + i,
      x: 5 + Math.random() * 90,
      y: 10 + Math.random() * 70,
      color: NOTE_COLORS[i % NOTE_COLORS.length],
      note: symbols[i % symbols.length],
    })));
    setTimeout(() => setParts([]), 3500);
  };

  const generate = useCallback(() => {
    if (generating || instruments.length === 0) return;
    setGen(true);
    spawnParticles();
    setTimeout(() => {
      const track = generateTrack(genre, mood, tempo, instruments, musicalKey);
      setTracks(p => [track, ...p]);
      setGen(false);
      setTab("library");
    }, 700 + Math.random() * 500);
  }, [genre, mood, tempo, instruments, musicalKey, generating]);

  const handlePlay = i => {
    const engine = engineRef.current;
    if (activeTrack === i && playing) {
      engine.stop(); setPlaying(false);
    } else {
      engine.stop();
      engine.play(tracks[i]);
      engine.setVolume(volume);
      setAct(i); setPlaying(true);
    }
  };

  const handleVolume = v => {
    setVolume(v);
    engineRef.current?.setVolume(v);
  };

  const handleDelete = i => {
    if (activeTrack === i) { engineRef.current?.stop(); setPlaying(false); setAct(null); }
    setTracks(p => p.filter((_, j) => j !== i));
    if (activeTrack > i) setAct(p => p - 1);
  };

  return (
    <div style={{ fontFamily: "var(--font)", position: "relative", overflow: "hidden" }}>

      {/* Floating particles */}
      {particles.map(p => (
        <div key={p.id} style={{
          position: "absolute", left: p.x + "%", top: p.y + "%",
          color: p.color, fontSize: "13px", fontWeight: "700",
          pointerEvents: "none", animation: "floatUp 3.5s ease-out forwards", zIndex: 10,
        }}>{p.note}</div>
      ))}

      {/* ── Header ── */}
      <div style={{ marginBottom: "28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px", flexWrap: "wrap" }}>
          <div style={{ width: "40px", height: "40px", borderRadius: "11px", flexShrink: 0, background: "linear-gradient(135deg,#7c6af7,#f472b6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px" }}>♪</div>
          <h1 style={{ margin: 0, fontSize: "24px", fontWeight: "700", color: "var(--text)" }}>AI Muse</h1>
          <span style={{ fontSize: "11px", padding: "3px 9px", borderRadius: "8px", background: "rgba(52,211,153,0.12)", color: "var(--green)", border: "1px solid rgba(52,211,153,0.25)" }}>Free</span>
          <span style={{ fontSize: "11px", padding: "3px 9px", borderRadius: "8px", background: "rgba(124,106,247,0.12)", color: "var(--accent2)", border: "1px solid rgba(124,106,247,0.25)" }}>🔊 Real Audio</span>
          <span style={{ fontSize: "11px", padding: "3px 9px", borderRadius: "8px", background: "rgba(244,114,182,0.1)", color: "var(--pink)", border: "1px solid rgba(244,114,182,0.25)" }}>No API Key</span>
          <span style={{ fontSize: "11px", padding: "3px 9px", borderRadius: "8px", background: "rgba(251,191,36,0.1)", color: "var(--yellow)", border: "1px solid rgba(251,191,36,0.25)" }}>CC0</span>
        </div>
        <p style={{ margin: 0, fontSize: "13px", color: "var(--text2)" }}>
          Generate &amp; <strong style={{ color: "var(--text)" }}>actually hear</strong> your copyright-free music — melody, bass, chords &amp; drums. No signup needed.
        </p>
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: "inline-flex", gap: "4px", marginBottom: "26px", background: "var(--bg2)", borderRadius: "24px", padding: "4px" }}>
        {[["create", "✦ Create"], ["library", `Library${tracks.length > 0 ? ` (${tracks.length})` : ""}`]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            padding: "8px 22px", borderRadius: "20px", fontSize: "13px", fontWeight: "600",
            cursor: "pointer", border: "none", transition: "all 0.2s",
            background: tab === id ? "rgba(124,106,247,0.2)" : "transparent",
            color: tab === id ? "var(--accent2)" : "var(--text2)",
          }}>{label}</button>
        ))}
      </div>

      {/* ── Create Tab ── */}
      {tab === "create" && (
        <div>
          <div style={{ marginBottom: "22px" }}>
            <p style={{ margin: "0 0 10px", fontSize: "11px", fontWeight: "700", color: "var(--text3)", letterSpacing: "0.07em", textTransform: "uppercase" }}>Genre</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {GENRES.map(g => <Chip key={g} label={g} active={genre === g} onClick={() => setGenre(g)} />)}
            </div>
          </div>

          <div style={{ marginBottom: "22px" }}>
            <p style={{ margin: "0 0 10px", fontSize: "11px", fontWeight: "700", color: "var(--text3)", letterSpacing: "0.07em", textTransform: "uppercase" }}>Mood</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {MOODS.map(m => <Chip key={m} label={m} active={mood === m} onClick={() => setMood(m)} ac="var(--pink)" ab="rgba(244,114,182,0.1)" abr="rgba(244,114,182,0.35)" />)}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginBottom: "22px" }}>
            <div>
              <p style={{ margin: "0 0 10px", fontSize: "11px", fontWeight: "700", color: "var(--text3)", letterSpacing: "0.07em", textTransform: "uppercase" }}>Tempo</p>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {TEMPOS.map(t => <Chip key={t} label={t} active={tempo === t} onClick={() => setTempo(t)} ac="var(--green)" ab="rgba(52,211,153,0.1)" abr="rgba(52,211,153,0.35)" />)}
              </div>
            </div>
            <div>
              <p style={{ margin: "0 0 10px", fontSize: "11px", fontWeight: "700", color: "var(--text3)", letterSpacing: "0.07em", textTransform: "uppercase" }}>Musical Key</p>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {KEYS.map(k => <Chip key={k} label={k} active={musicalKey === k} onClick={() => setKey(k)} ac="#60a5fa" ab="rgba(96,165,250,0.1)" abr="rgba(96,165,250,0.35)" />)}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: "26px" }}>
            <p style={{ margin: "0 0 10px", fontSize: "11px", fontWeight: "700", color: "var(--text3)", letterSpacing: "0.07em", textTransform: "uppercase" }}>Instruments <span style={{ fontWeight: "400", textTransform: "none" }}>— pick multiple</span></p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {INSTRUMENTS.map(ins => <Chip key={ins} label={ins} active={instruments.includes(ins)} onClick={() => toggleIns(ins)} ac="var(--yellow)" ab="rgba(251,191,36,0.1)" abr="rgba(251,191,36,0.35)" />)}
            </div>
          </div>

          <button onClick={generate} disabled={generating || instruments.length === 0} style={{
            width: "100%", padding: "16px", borderRadius: "13px", fontSize: "16px", fontWeight: "700",
            cursor: generating || instruments.length === 0 ? "not-allowed" : "pointer",
            border: "none", transition: "all 0.3s",
            background: generating ? "rgba(124,106,247,0.2)" : "linear-gradient(135deg,#7c6af7,#a78bfa,#f472b6)",
            color: generating ? "var(--accent2)" : "#fff",
            boxShadow: generating ? "none" : "0 6px 28px rgba(124,106,247,0.35)",
          }}>
            {generating
              ? <span style={{ animation: "pulse 1s infinite" }}>♪ Composing your track...</span>
              : "✦ Generate & Play — Free & Instant"}
          </button>

          {instruments.length === 0 && <p style={{ margin: "8px 0 0", fontSize: "12px", color: "var(--text3)", textAlign: "center" }}>Select at least one instrument</p>}

          <div style={{ marginTop: "16px", padding: "12px 14px", borderRadius: "10px", background: "var(--bg2)", border: "1px solid var(--border)" }}>
            <p style={{ margin: 0, fontSize: "12px", color: "var(--text3)", lineHeight: "1.7" }}>
              🔊 <strong style={{ color: "var(--text2)" }}>Real Audio</strong> — melody, bass, chords &amp; drums via Web Audio API &nbsp;·&nbsp;
              ✓ No API key &nbsp;·&nbsp; ✓ Works offline &nbsp;·&nbsp; ✓ CC0 Public Domain
            </p>
          </div>
        </div>
      )}

      {/* ── Library Tab ── */}
      {tab === "library" && (
        <div>
          {tracks.length === 0 ? (
            <div style={{ textAlign: "center", padding: "64px 24px", border: "1px dashed var(--border2)", borderRadius: "14px" }}>
              <p style={{ fontSize: "44px", margin: "0 0 14px" }}>♪</p>
              <p style={{ margin: "0 0 18px", color: "var(--text2)", fontSize: "14px" }}>No tracks yet — generate and hear your first one!</p>
              <button onClick={() => setTab("create")} style={{ padding: "10px 24px", borderRadius: "20px", fontSize: "13px", fontWeight: "600", cursor: "pointer", border: "none", background: "rgba(124,106,247,0.18)", color: "var(--accent2)" }}>Start Creating →</button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text2)" }}>{tracks.length} track{tracks.length !== 1 ? "s" : ""}</p>
                <button onClick={() => { if (confirm("Clear all tracks?")) { engineRef.current?.stop(); setTracks([]); setAct(null); setPlaying(false); } }}
                  style={{ fontSize: "12px", padding: "4px 12px", borderRadius: "8px", background: "transparent", border: "1px solid var(--border)", color: "var(--text3)", cursor: "pointer" }}>Clear All</button>
              </div>
              {tracks.map((t, i) => (
                <TrackCard key={i} track={t} index={i}
                  isActive={activeTrack === i}
                  isPlaying={playing && activeTrack === i}
                  onPlay={handlePlay} onDelete={handleDelete}
                  volume={volume} onVolume={handleVolume}
                />
              ))}
              <div style={{ textAlign: "center", padding: "14px", border: "1px dashed var(--border)", borderRadius: "12px" }}>
                <button onClick={() => setTab("create")} style={{ padding: "8px 22px", borderRadius: "20px", fontSize: "13px", fontWeight: "500", cursor: "pointer", background: "transparent", color: "var(--text2)", border: "1px solid var(--border2)" }}>+ Generate Another Track</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div style={{ marginTop: "40px", paddingTop: "14px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <p style={{ margin: 0, fontSize: "11px", color: "var(--text3)" }}>All tracks · CC0 Public Domain · No rights reserved</p>
        <p style={{ margin: 0, fontSize: "11px", color: "var(--text3)" }}>AI Muse · Audio Edition</p>
      </div>
    </div>
  );
}
