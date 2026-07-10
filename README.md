# Nyra — Your Placement Prep Search Engine

A personal search engine, built from scratch, over YOUR OWN notes — DSA
topics, OS/DBMS concepts, project explanations, interview answers. No
external search API. No AI wrapper. Every ranking number is computed by
hand-written code you can explain in an interview.

## Core engine (unchanged from v1)
- **BFS crawler** (`crawler.js`) — for optionally importing a blog/docs page
- **Inverted index** (`indexer.js`) — `Map<word, Map<docId, freq>>`
- **TF-IDF ranking** — computed manually, inspectable per result
- **Trie** (`trie.js`) — instant autocomplete
- **Cosine similarity** (`indexer.js`) — powers "related notes"

## Features
1. Add / edit / delete notes
2. Tags — filter by topic (dsa, os, dbms, projects, ...)
3. Persistent storage — saved to `backend/data/docs.json`, survives restarts
4. Bulk import — paste many notes at once, separated by `---`
5. Star / bookmark important notes
6. **Weak-topic tracker** — a note searched 3+ times gets flagged "revise this"
7. Search history — last 20 searches, click to re-run
8. **Related notes** — cosine similarity over TF-IDF vectors, shown on every note
9. Export/print — browser print-to-PDF, styled for clean output
10. Dark / light theme toggle (saved to localStorage)
11. Keyboard shortcuts — `/` to search, `n` for new note, `Esc` to close
12. Word count + estimated reading time per note
13. Markdown support in note content (via marked.js)
14. **Quiz mode** — random note title shown, you recall the answer, then reveal
15. Analytics dashboard — total notes, weak topics, tag breakdown, search count

## Running it

```bash
cd backend
npm install
node server.js
```

Then open `public/index.html` in your browser. The demo corpus (10 CS/IR
notes) loads on first run — replace it with your own notes anytime.

## Why this is a strong interview project

- It's not a demo you built once — it's a tool you can actually use for
  your own placement prep, which makes the story genuine.
- Every "smart" feature (weak-topic tracking, related notes) is powered by
  a real algorithm you can explain: search-frequency counting, cosine
  similarity over TF-IDF vectors — not an API call.
- Talking points:
  - "How does related-notes work?" → cosine similarity between TF-IDF
    vectors, computed from the same inverted index used for search.
  - "How do you know which topics are weak?" → track how often a note
    surfaces in top-3 search results; frequent searches signal a gap.
  - "Why build search instead of using Ctrl+F?" → ranking, not just
    matching — TF-IDF surfaces the most relevant note, not just any note
    containing the word.

## Resume line
> Built a personal search engine for placement-prep notes — BFS crawler,
> hand-written inverted index, TF-IDF ranking, and cosine-similarity based
> "related notes" — with weak-topic tracking and quiz mode for active
> recall. Used daily for my own DSA/CS revision.
