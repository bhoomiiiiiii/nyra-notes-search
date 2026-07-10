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

// ---------------- MULTI-USER SUPPORT ----------------
app.use("/api", (req, res, next) => {
  req.username = (req.header("x-username") || "guest").toLowerCase().trim().slice(0, 40) || "guest";
  next();
});

const index = new SearchIndex();

let notes = loadDocs();
if (!notes) {
  notes = sampleCorpus.map((d) => ({
    id: d.id,
    owner: "demo",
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
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(h.slice(-500), null, 2));
}
let searchHistory = loadHistory();

const WEAK_TOPIC_THRESHOLD = 3;

function visibleTo(username) {
  return notes.filter((n) => n.owner === username || n.owner === "demo");
}

function rebuildIndex() {
  index.buildFromDocuments(notes.map((n) => ({ id: n.id, url: `note-${n.id}`, title: n.title, text: n.text })));
}
rebuildIndex();

function persist() { saveDocs(notes); }

app.get("/api/notes", (req, res) => {
  let out = visibleTo(req.username);
  if (req.query.tag) out = out.filter((n) => n.tags.includes(req.query.tag));
  if (req.query.starred === "true") out = out.filter((n) => n.starred);
  out = out
    .slice()
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((n) => ({ ...n, wordCount: n.text.trim().split(/\s+/).length }));
  const allTags = [...new Set(visibleTo(req.username).flatMap((n) => n.tags))];
  res.json({ notes: out, allTags });
});

app.get("/api/notes/:id", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id) && (n.owner === req.username || n.owner === "demo"));
  if (!note) return res.status(404).json({ error: "Not found" });
  res.json(note);
});

app.post("/api/notes", (req, res) => {
  const { title, text, tags = [] } = req.body;
  if (!title || !text) return res.status(400).json({ error: "title and text are required" });
  const note = {
    id: nextId++,
    owner: req.username,
    title, text, tags,
    starred: false, searchCount: 0,
    createdAt: Date.now(), updatedAt: Date.now(),
  };
  notes.push(note);
  persist(); rebuildIndex();
  res.json(note);
});

app.put("/api/notes/:id", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id) && n.owner === req.username);
  if (!note) return res.status(404).json({ error: "Not found or not yours to edit" });
  const { title, text, tags } = req.body;
  if (title !== undefined) note.title = title;
  if (text !== undefined) note.text = text;
  if (tags !== undefined) note.tags = tags;
  note.updatedAt = Date.now();
  persist(); rebuildIndex();
  res.json(note);
});

app.delete("/api/notes/:id", (req, res) => {
  const idx = notes.findIndex((n) => n.id === Number(req.params.id) && n.owner === req.username);
  if (idx === -1) return res.status(404).json({ error: "Not found or not yours to delete" });
  notes.splice(idx, 1);
  persist(); rebuildIndex();
  res.json({ ok: true });
});

app.post("/api/notes/:id/star", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id) && (n.owner === req.username || n.owner === "demo"));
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
    const note = { id: nextId++, owner: req.username, title, text, tags, starred: false, searchCount: 0, createdAt: Date.now(), updatedAt: Date.now() };
    notes.push(note);
    created.push(note);
  }
  persist(); rebuildIndex();
  res.json({ created: created.length, notes: created });
});

app.get("/api/notes/:id/related", (req, res) => {
  const id = Number(req.params.id);
  const related = index.relatedDocs(id, 8)
    .map((r) => {
      const n = notes.find((nn) => nn.id === r.docId);
      return n ? { id: r.docId, title: n.title, similarity: r.similarity, tags: n.tags, owner: n.owner } : null;
    })
    .filter((r) => r && (r.owner === req.username || r.owner === "demo"))
    .slice(0, 4);
  res.json({ related });
});

app.get("/api/search", (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) return res.json({ query: q, results: [] });

  const rawResults = index.search(q, 30);
  const mine = visibleTo(req.username);
  const mineIds = new Set(mine.map((n) => n.id));
  const results = rawResults.filter((r) => mineIds.has(r.docId)).slice(0, 10);

  results.slice(0, 3).forEach((r) => {
    const note = notes.find((n) => n.id === r.docId);
    if (note) note.searchCount += 1;
  });
  persist();

  searchHistory.push({ username: req.username, query: q, timestamp: Date.now(), resultCount: results.length });
  saveHistory(searchHistory);

  const enriched = results.map((r) => {
    const note = notes.find((n) => n.id === r.docId);
    return { ...r, tags: note?.tags || [], starred: note?.starred || false };
  });

  res.json({ query: q, results: enriched, stats: { totalDocs: mine.length, uniqueTerms: index.stats().uniqueTerms } });
});

app.get("/api/autocomplete", (req, res) => {
  const prefix = (req.query.q || "").trim().toLowerCase();
  if (!prefix) return res.json({ suggestions: [] });
  res.json({ suggestions: index.autocomplete(prefix, 6) });
});

app.get("/api/search-history", (req, res) => {
  const mine = searchHistory.filter((h) => h.username === req.username);
  res.json({ history: mine.slice(-20).reverse() });
});

app.get("/api/quiz", (req, res) => {
  const mine = visibleTo(req.username);
  if (mine.length === 0) return res.status(404).json({ error: "No notes yet" });
  const note = mine[Math.floor(Math.random() * mine.length)];
  res.json({ id: note.id, title: note.title, tags: note.tags });
});

app.get("/api/analytics", (req, res) => {
  const mine = visibleTo(req.username);
  const tagCounts = {};
  mine.forEach((n) => n.tags.forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));

  const weakTopics = mine
    .filter((n) => n.searchCount >= WEAK_TOPIC_THRESHOLD)
    .sort((a, b) => b.searchCount - a.searchCount)
    .map((n) => ({ id: n.id, title: n.title, searchCount: n.searchCount }));

  const mostSearched = mine
    .slice()
    .sort((a, b) => b.searchCount - a.searchCount)
    .slice(0, 5)
    .map((n) => ({ id: n.id, title: n.title, searchCount: n.searchCount }));

  res.json({
    totalNotes: mine.length,
    totalStarred: mine.filter((n) => n.starred).length,
    tagCounts,
    weakTopics,
    mostSearched,
    totalSearches: searchHistory.filter((h) => h.username === req.username).length,
  });
});

app.post("/api/crawl", async (req, res) => {
  const { seedUrl, maxPages = 15 } = req.body;
  if (!seedUrl) return res.status(400).json({ error: "seedUrl is required" });
  try {
    const docs = await crawl([seedUrl], Math.min(maxPages, 30), true);
    if (docs.length === 0) return res.status(422).json({ error: "Crawl returned 0 pages (site may block bots)." });
    const created = docs.map((d) => ({
      id: nextId++, owner: req.username, title: d.title, text: d.text, tags: ["crawled"],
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
app.listen(PORT, () => console.log(`Multi-user notes search engine running on http://localhost:${PORT}`));