# ✦ AI Wrapped

**Your year with AI, wrapped.** A Spotify Wrapped-style recap of your conversations with ChatGPT and Claude.

Drop in your chat export and get a set of animated story slides: how many chats you had, how many words you typed, your busiest month, your peak chat hour, what you talked about most, your AI personality, and a share card you can download and post.

**🔒 Your chats never leave your device.** The export is opened and analyzed inside your browser. Nothing is uploaded, stored or sent to a server.

<!-- After deploying, replace this with your live link -->
**[Try it live →](https://YOUR-SITE.vercel.app)**

![AI Wrapped landing page](docs/screenshots/landing.png)

---

## What you get

Tap through 13+ animated slides, each one about a different part of your year:

![Recap slides](docs/screenshots/slides.png)

| Slide | What it shows |
| --- | --- |
| Intro | Which AI it was (ChatGPT, Claude, or both) and the year |
| Conversations | Total chats and messages sent |
| Words typed | How much you wrote (in novels or pages) |
| Busiest month | Month-by-month chart, plus your favorite day of the week |
| Peak chat hour | 24-hour chart. Are you a night owl or an early bird? |
| Top topics | The words that came up across the most conversations |
| Longest deep dive | The conversation with the most back-and-forth |
| Longest streak | Most days in a row you chatted with AI |
| Manners | How often you said please or thank you |
| Code | How many code blocks the AI wrote you, and in which languages |
| ChatGPT vs Claude | Your split, if you upload both |
| First chat | Your first conversation of the year |
| AI personality | The Debugger, The Night Owl Philosopher, The Endlessly Curious… |

### Share card

The last slide is a card you can download as a PNG and post:

<p align="center">
  <img src="docs/screenshots/share_card.png" alt="Share card" width="340" />
</p>

---

## How to use it

1. **Request your export.** The app walks you through it:

   - **ChatGPT:** Settings → Data controls → Export data. The email usually comes within minutes.
   - **Claude:** Settings → Privacy → Export data. This can take a few hours (up to 12). Claude sends a *manifest* file with several links. You only need `conversations-000.zip`. If you drop the manifest into the app, it shows you the right link.
2. **Drop the ZIP into the app.** No need to unzip it. You can drop ChatGPT and Claude exports together.
3. **Tap through your recap**, then download your share card.

No export yet? Click **Try it with demo data** to see what it looks like.

---

## How it works

```
 your .zip ──► Web Worker ──► parsers.js ──► stats.js ──► only the stats ──► slides + share card
               (unzips with    (ChatGPT +      (counts,
                JSZip, off the  Claude formats   charts, topics,
                main thread)    → one shape)     persona)
```

- **Runs fully in the browser.** The ZIP is read with [JSZip](https://stuk.github.io/jszip/) inside a Web Worker, so big exports (100MB+) don't freeze the page. Only the computed numbers are sent back to the page; the raw chats stay inside the worker.
- **One parser per platform.** Each export format is converted into the same shape: `{ platform, title, createdAt, messages: [{ role, text, t }] }`. The stats code only works with that shape, so adding another chatbot means writing one new parser.
- **Handles real-world exports.** It supports ChatGPT's tree of message branches (it only counts the version you kept), Claude's newer manifest and multi-ZIP export, ZIPs inside ZIPs, and JSON Lines files.
- **Topics** come from counting how many *different* conversations a word shows up in, with common filler words and contractions removed. This way one very long chat can't take over your top topics.
- **No tracking.** There are no analytics and no outside requests. Even the font is bundled with the app.

### Tech stack

React · Vite · JSZip · html-to-image · Web Workers · plain CSS (neo-brutalist style, no UI library)

---

## Run it locally

```bash
git clone https://github.com/YOUR-USERNAME/ai-wrapped.git
cd ai-wrapped
npm install
npm run dev
```

Open http://localhost:5173.

## Deploy your own (free)

**Vercel:** import the repo at [vercel.com/new](https://vercel.com/new) and click **Deploy**. Vercel detects Vite automatically (build command `npm run build`, output folder `dist`).

**Netlify:** same idea. Use build command `npm run build` and publish directory `dist`.

After deploying, put your URL in [`src/lib/brand.js`](src/lib/brand.js) so it shows on the share card and slides:

```js
export const SITE_URL = 'your-site.vercel.app';
```

---

## Project structure

```
src/
├── App.jsx                 # screens: landing → year picker → story
├── main.jsx
├── styles.css              # the whole neo-brutalist theme
├── lib/
│   ├── parsers.js          # ChatGPT + Claude export → one shared shape
│   ├── stats.js            # yearly stats, topics, persona
│   ├── worker.js           # unzips + parses off the main thread
│   ├── demoData.js         # fake data for the demo button
│   └── brand.js            # app name + URL for the watermark
└── components/
    ├── Landing.jsx         # hero, drag-and-drop, manifest helper
    ├── ExportGuide.jsx     # step-by-step export instructions
    ├── YearPicker.jsx      # shown when an export spans several years
    ├── Story.jsx           # the animated slides
    └── ShareCard.jsx       # downloadable summary card
```

---

Not affiliated with OpenAI or Anthropic. ChatGPT and Claude are trademarks of their owners.