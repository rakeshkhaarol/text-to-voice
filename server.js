const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

let EdgeTTS;
try {
  EdgeTTS = require("node-edge-tts").EdgeTTS;
  if (!EdgeTTS) throw new Error("EdgeTTS export nahi mila");
} catch (e) {
  console.error("❌ 'node-edge-tts' load nahi ho paaya. Yeh command chalao: npm install node-edge-tts");
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

const AUDIO_DIR = path.join(__dirname, "public", "audio");
const HISTORY_FILE = path.join(AUDIO_DIR, "history.json");

if (!fs.existsSync(AUDIO_DIR)) fs.mkdirSync(AUDIO_DIR, { recursive: true });
if (!fs.existsSync(HISTORY_FILE)) fs.writeFileSync(HISTORY_FILE, "[]");

function readHistory() {
  try { return JSON.parse(fs.readFileSync(HISTORY_FILE, "utf-8")); } catch { return []; }
}
function writeHistory(data) {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(data, null, 2));
}

const VOICE_PRESETS = {
  // Hindi - confirmed working
  hi_madhur: { voice: "hi-IN-MadhurNeural", label: "Madhur (Hindi Male)" },
  hi_swara:  { voice: "hi-IN-SwaraNeural", label: "Swara (Hindi Female)" },

  // English India accent
  en_prabhat_in: { voice: "en-IN-PrabhatNeural", label: "Prabhat (English India Male)" },
  en_neerja_in:  { voice: "en-IN-NeerjaNeural", label: "Neerja (English India Female)" },

  // English US
  en_guy_us:   { voice: "en-US-GuyNeural", label: "Guy (English US Male)" },
  en_aria_us:  { voice: "en-US-AriaNeural", label: "Aria (English US Female)" },
  en_jenny_us: { voice: "en-US-JennyNeural", label: "Jenny (English US Female)" },

  // English UK
  en_ryan_uk:  { voice: "en-GB-RyanNeural", label: "Ryan (English UK Male)" },
  en_sonia_uk: { voice: "en-GB-SoniaNeural", label: "Sonia (English UK Female)" }
};

function cleanupOldFiles() {
  const history = readHistory();
  const now = Date.now();
  const kept = history.filter((item) => {
    if (now - item.createdAt > 24 * 60 * 60 * 1000) {
      const filePath = path.join(AUDIO_DIR, item.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return false;
    }
    return true;
  });
  writeHistory(kept);
}
setInterval(cleanupOldFiles, 60 * 60 * 1000);

app.post("/api/tts", async (req, res) => {
  const { text, voiceKey } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: "Text khaali nahi ho sakta." });
  }
  if (text.length > 3000) {
    return res.status(400).json({ error: "Text 3000 characters se zyada nahi ho sakta." });
  }

  const preset = VOICE_PRESETS[voiceKey];
  if (!preset) {
    return res.status(400).json({ error: "Invalid voice select ki gayi hai." });
  }

  const filename = `tts_${crypto.randomUUID()}.mp3`;
  const filepath = path.join(AUDIO_DIR, filename);

  try {
    const tts = new EdgeTTS({ voice: preset.voice });
    await tts.ttsPromise(text, filepath);

    const history = readHistory();
    history.unshift({ filename, text: text.slice(0, 80), voiceLabel: preset.label, createdAt: Date.now() });
    writeHistory(history);

    res.json({ url: `/audio/${filename}`, filename });
  }  catch (e) {
    console.error("❌ TTS FULL ERROR:", e);
    console.error("❌ TTS error stack:", e && e.stack);
    console.error("❌ TTS error stringified:", JSON.stringify(e));
    res.status(500).json({ error: "Audio generate nahi ho paayi." });
  }
});

app.get("/api/history", (req, res) => {
  const history = readHistory();

  // Jo files disk se manually delete ho chuki hain, unhe history se bhi hata do
  const validEntries = history.filter((item) => {
    const filePath = path.join(AUDIO_DIR, item.filename);
    return fs.existsSync(filePath);
  });

  if (validEntries.length !== history.length) {
    writeHistory(validEntries); // history.json ko sync kar do
  }

  res.json(validEntries);
});

app.delete("/api/history/:filename", (req, res) => {
  const { filename } = req.params;
  if (!filename.startsWith("tts_") || filename.includes("..") || filename.includes("/")) {
    return res.status(400).json({ error: "Invalid filename." });
  }
  const filePath = path.join(AUDIO_DIR, filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  writeHistory(readHistory().filter((item) => item.filename !== filename));
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`✅ Server chal raha hai: http://localhost:${PORT}`);
});