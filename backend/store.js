// Simple file-based persistence for the user's own notes.
// Keeps everything in a single JSON file so notes survive server restarts —
// no database needed for a personal, single-user tool like this.

const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "data", "docs.json");

function ensureDataDir() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function loadDocs() {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) return null; // signals "no notes yet"
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function saveDocs(docs) {
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(docs, null, 2), "utf-8");
}

module.exports = { loadDocs, saveDocs };
