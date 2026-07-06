# Awaaz — Text to Voice App

Text ko real jaisi awaaz (Microsoft Edge Neural Voices) mein badalne wala full-stack app, saath mein voice selection aur history feature.

## Features

- **Voice selection**: 8 neural voices — Hindi (Swara, Madhur), English-India (Neerja, Prabhat), English-US (Aria, Guy), English-UK (Sonia, Ryan). Jo voice choose karo, usi awaaz mein audio banega.
- **History**: Har generate ki hui audio server par save hoti hai. Page refresh karne ke baad bhi purani audio wahin milegi — sun sakte ho, download kar sakte ho, ya delete kar sakte ho.
- **24-hour auto cleanup**: 24 ghante se purani audio files aur unki history entries apne aap delete ho jaati hain.
- **Animated voice orb**: Generate hote waqt visual feedback.

## Setup

```bash
npm install
npm start
```

Server `http://localhost:3000` par chalega.

**Zaroori:** Is app ko Microsoft ke Edge TTS service tak internet access chahiye. Agar aap kisi restricted/firewalled network (jaise corporate proxy ya sandbox) par chala rahe ho aur "Voice generate nahi ho payi" error aaye, to normal internet connection (apne laptop/PC) par try karein.

## API Endpoints

- `GET /api/voices` — available voices ki list
- `POST /api/tts` — `{ text, voice }` bhejo, audio generate hoga
- `GET /api/history` — history list
- `DELETE /api/history/:id` — ek history entry delete karo

## Tech Stack

- Backend: Node.js, Express, `node-edge-tts`
- Frontend: Plain HTML/CSS/JS (koi framework nahi)
- Storage: `history.json` file (metadata) + `public/audio/` folder (mp3 files)
