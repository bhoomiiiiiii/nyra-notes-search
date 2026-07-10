const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const { crawl } = require("./crawler");
const SearchIndex = require("./indexer");
const sampleCorpus = require("./sampleCorpus");
const { loadDocs, saveDocs } = require("./store");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "..", "public")));

const index = new SearchIndex();

// ---------- In-memory state, backed by JSON files on disk ----------
let notes = loadDocs(); // [{id, title, text, tags, starred, searchCount, createdAt, updatedAt}]
if (!notes) {
  notes = sampleCorpus.map((d) => ({
    id: d.id,
    title: d.title,
    text: d.text,
    tags: ["demo"],
    starred: false,
    searchCount: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }));
  saveDocs(notes);
}
let nextId = Math.max(0, ...notes.map((n) => n.id)) + 1;

const HISTORY_FILE = path.join(__dirname, "data", "history.json");
function loadHistory() {
  try { return JSON.parse(fs.readFileSync(HISTORY_FILE, "utf-8")); } catch { return []; }
}
function saveHistory(h) {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(h.slice(-200), null, 2));
}
let searchHistory = loadHistory();

const WEAK_TOPIC_THRESHOLD = 3; // searched this many times => flagged as "revise this"

function rebuildIndex() {
  index.buildFromDocuments(notes.map((n) => ({ id: n.id, url: `note-${n.id}`, title: n.title, text: n.text })));
}
rebuildIndex();

function persist() { saveDocs(notes); }

// ---------------- NOTES CRUD ----------------

app.get("/api/notes", (req, res) => {
  let out = notes;
  if (req.query.tag) out = out.filter((n) => n.tags.includes(req.query.tag));
  if (req.query.starred === "true") out = out.filter((n) => n.starred);
  out = out
    .slice()
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((n) => ({ ...n, wordCount: n.text.trim().split(/\s+/).length }));
  res.json({ notes: out, allTags: [...new Set(notes.flatMap((n) => n.tags))] });
});

app.get("/api/notes/:id", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: "Not found" });
  res.json(note);
});

app.post("/api/notes", (req, res) => {
  const { title, text, tags = [] } = req.body;
  if (!title || !text) return res.status(400).json({ error: "title and text are required" });
  const note = {
    id: nextId++,
    title, text, tags,
    starred: false, searchCount: 0,
    createdAt: Date.now(), updatedAt: Date.now(),
  };
  notes.push(note);
  persist(); rebuildIndex();
  res.json(note);
});

app.put("/api/notes/:id", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: "Not found" });
  const { title, text, tags } = req.body;
  if (title !== undefined) note.title = title;
  if (text !== undefined) note.text = text;
  if (tags !== undefined) note.tags = tags;
  note.updatedAt = Date.now();
  persist(); rebuildIndex();
  res.json(note);
});

app.delete("/api/notes/:id", (req, res) => {
  const idx = notes.findIndex((n) => n.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  notes.splice(idx, 1);
  persist(); rebuildIndex();
  res.json({ ok: true });
});

app.post("/api/notes/:id/star", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: "Not found" });
  note.starred = !note.starred;
  persist();
  res.json(note);
});

app.post("/api/notes/bulk", (req, res) => {
  const { raw } = req.body;
  if (!raw) return res.status(400).json({ error: "raw text required" });

  const blocks = raw.split(/\n---+\n/).map((b) => b.trim()).filter(Boolean);
  const created = [];
  for (const block of blocks) {
    const lines = block.split("\n");
    let title = "Untitled", tags = [], bodyStart = 0;
    if (/^title:/i.test(lines[0] || "")) { title = lines[0].replace(/^title:/i, "").trim(); bodyStart = 1; }
    if (/^tags:/i.test(lines[1] || "")) { tags = lines[1].replace(/^tags:/i, "").split(",").map((t) => t.trim()).filter(Boolean); bodyStart = 2; }
    const text = lines.slice(bodyStart).join("\n").trim();
    if (!text) continue;
    const note = { id: nextId++, title, text, tags, starred: false, searchCount: 0, createdAt: Date.now(), updatedAt: Date.now() };
    notes.push(note);
    created.push(note);
  }
  persist(); rebuildIndex();
  res.json({ created: created.length, notes: created });
});

app.get("/api/notes/:id/related", (req, res) => {
  const id = Number(req.params.id);
  const related = index.relatedDocs(id, 4).map((r) => {
    const n = notes.find((nn) => nn.id === r.docId);
    return { id: r.docId, title: n?.title, similarity: r.similarity, tags: n?.tags };
  });
  res.json({ related });
});

// ---------------- SEARCH ----------------

app.get("/api/search", (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) return res.json({ query: q, results: [] });

  const results = index.search(q, 10);

  results.slice(0, 3).forEach((r) => {
    const note = notes.find((n) => n.id === r.docId);
    if (note) note.searchCount += 1;
  });
  persist();

  searchHistory.push({ query: q, timestamp: Date.now(), resultCount: results.length });
  saveHistory(searchHistory);

  const enriched = results.map((r) => {
    const note = notes.find((n) => n.id === r.docId);
    return { ...r, tags: note?.tags || [], starred: note?.starred || false };
  });

  res.json({ query: q, results: enriched, stats: index.stats() });
});

app.get("/api/autocomplete", (req, res) => {
  const prefix = (req.query.q || "").trim().toLowerCase();
  if (!prefix) return res.json({ suggestions: [] });
  res.json({ suggestions: index.autocomplete(prefix, 6) });
});

app.get("/api/search-history", (req, res) => {
  res.json({ history: searchHistory.slice(-20).reverse() });
});

// ---------------- QUIZ MODE ----------------

app.get("/api/quiz", (req, res) => {
  if (notes.length === 0) return res.status(404).json({ error: "No notes yet" });
  const note = notes[Math.floor(Math.random() * notes.length)];
  res.json({ id: note.id, title: note.title, tags: note.tags });
});

// ---------------- ANALYTICS ----------------

app.get("/api/analytics", (req, res) => {
  const tagCounts = {};
  notes.forEach((n) => n.tags.forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));

  const weakTopics = notes
    .filter((n) => n.searchCount >= WEAK_TOPIC_THRESHOLD)
    .sort((a, b) => b.searchCount - a.searchCount)
    .map((n) => ({ id: n.id, title: n.title, searchCount: n.searchCount }));

  const mostSearched = notes
    .slice()
    .sort((a, b) => b.searchCount - a.searchCount)
    .slice(0, 5)
    .map((n) => ({ id: n.id, title: n.title, searchCount: n.searchCount }));

  res.json({
    totalNotes: notes.length,
    totalStarred: notes.filter((n) => n.starred).length,
    tagCounts,
    weakTopics,
    mostSearched,
    totalSearches: searchHistory.length,
  });
});

// ---------------- LIVE CRAWL (bonus, kept from v1) ----------------

app.post("/api/crawl", async (req, res) => {
  const { seedUrl, maxPages = 15 } = req.body;
  if (!seedUrl) return res.status(400).json({ error: "seedUrl is required" });
  try {
    const docs = await crawl([seedUrl], Math.min(maxPages, 30), true);
    if (docs.length === 0) return res.status(422).json({ error: "Crawl returned 0 pages (site may block bots)." });
    const created = docs.map((d) => ({
      id: nextId++, title: d.title, text: d.text, tags: ["crawled"],
      starred: false, searchCount: 0, createdAt: Date.now(), updatedAt: Date.now(),
    }));
    notes.push(...created);
    persist(); rebuildIndex();
    res.json({ ok: true, imported: created.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Notes search engine running on http://localhost:${PORT}`));
