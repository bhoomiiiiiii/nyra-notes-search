<div align="center">

# 🔍 Nyra
### A personal search engine, built from scratch, for placement-prep notes

No search API. No AI wrapper. Every ranking number on screen is computed
by hand-written code — a BFS crawler, a self-built inverted index, and
TF-IDF ranking you can inspect per result.

![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?logo=javascript&logoColor=black)
![License](https://img.shields.io/badge/license-MIT-blue)
![Status](https://img.shields.io/badge/status-active-success)

<!-- 🔗 Add your live demo link here once deployed -->
**[Live Demo →](#)** &nbsp;·&nbsp; **[Report Bug](../../issues)** &nbsp;·&nbsp; **[Request Feature](../../issues)**

</div>

---

## 📸 Screenshots

<!--
  Add screenshots here once you have them. Steps:
  1. Run the app locally, take screenshots (search results, note detail, analytics, quiz mode)
  2. Save them in a new folder: screenshots/
  3. Replace the lines below with:
     ![Search results](screenshots/search.png)
     ![Analytics dashboard](screenshots/analytics.png)
-->
| Search & Ranking | Analytics Dashboard |
|---|---|
| *screenshot coming soon* | *screenshot coming soon* |

| Note Detail + Related Notes | Quiz Mode |
|---|---|
| *screenshot coming soon* | *screenshot coming soon* |

---

## 🧠 What this actually is

A **personal knowledge search engine** — you feed it your own DSA, OS,
DBMS, and project notes, and it indexes and ranks them the way a real
search engine would, using algorithms implemented from scratch rather
than a vector database or third-party search API.

Built while preparing for placements, to replace scrolling through
scattered notes with an actual search — and to demonstrate information
retrieval fundamentals (inverted index, TF-IDF, BFS, Trie, cosine
similarity) in a working system rather than an isolated LeetCode problem.

## ⚙️ Core engine

| Component | File | Concept |
|---|---|---|
| Web crawler | `backend/crawler.js` | **BFS** over the web graph (queue-based) |
| Autocomplete | `backend/trie.js` | **Trie** (prefix tree) — O(prefix length) lookup |
| Search index | `backend/indexer.js` | **Inverted index** (`Map<word, Map<docId, freq>>`) |
| Ranking | `backend/indexer.js` | **TF-IDF**, computed and shown per matched term |
| Related notes | `backend/indexer.js` | **Cosine similarity** over TF-IDF vectors |

## ✨ Features

- 📝 Add / edit / delete notes, with **tags** for filtering
- 💾 Persistent storage (JSON file — survives restarts)
- 📥 Bulk import — paste many notes at once, separated by `---`
- ⭐ Star / bookmark important notes
- 🚩 **Weak-topic tracker** — a note searched 3+ times gets auto-flagged "revise this"
- 🕒 Search history — last 20 searches, click to re-run
- 🔗 **Related notes** — cosine similarity across your own notes
- 🖨️ Export / print to PDF
- 🌗 Dark / light theme toggle
- ⌨️ Keyboard shortcuts — `/` to search, `n` for new note, `Esc` to close
- 📊 Word count + estimated reading time per note
- ✍️ Markdown support in note content
- 🎯 **Quiz mode** — active recall practice on your own notes
- 📈 Analytics dashboard — weak topics, tag breakdown, search activity

## 🛠️ Tech stack

**Backend:** Node.js, Express, Axios, Cheerio
**Frontend:** Vanilla JS, HTML5, CSS3 (no framework — kept dependency-free by design)
**Storage:** JSON file-based persistence

## 🚀 Running locally

```bash
git clone https://github.com/bhoomiiiiiii/nyra-notes-search.git
cd nyra-notes-search/backend
npm install
node server.js
```

Then open `public/index.html` in your browser. A demo corpus (10 CS/IR
notes) loads on first run — replace it with your own notes anytime via
"+ New note" or "+ Bulk import".

## 💬 Why this project

- Every "smart" feature is powered by a real, explainable algorithm —
  not an API call. Interview-ready talking points:
  - **"How does ranking work?"** → TF-IDF, computed live, visible per result.
  - **"How does related-notes work?"** → cosine similarity between
    TF-IDF vectors built from the same inverted index used for search.
  - **"How do you know which topics are weak?"** → search-frequency
    tracking — a note surfacing repeatedly in results signals a gap.
  - **"Why a queue and not a stack in the crawler?"** → BFS vs DFS trade-off.
- Used for my own placement-prep revision, not just a one-off demo.

## 📄 License

MIT — free to use, modify, and learn from.

---

<div align="center">
<sub>Built solo by <a href="https://github.com/bhoomiiiiiii">Bhoomi Arora</a></sub>
</div>
