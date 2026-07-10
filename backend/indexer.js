// Indexer — builds an inverted index (word -> documents) and scores
// query matches using TF-IDF (Term Frequency - Inverse Document Frequency).
//
// TF-IDF intuition:
//   TF  = how often a word appears in THIS document (local importance)
//   IDF = how rare that word is ACROSS all documents (global importance)
//   A word that's frequent here but rare elsewhere = strong signal.

const Trie = require("./trie");

const STOPWORDS = new Set([
  "the", "is", "at", "which", "on", "a", "an", "and", "or", "of", "to",
  "in", "for", "with", "this", "that", "it", "as", "are", "was", "be",
  "by", "from", "but", "not", "have", "has", "had",
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

class SearchIndex {
  constructor() {
    this.documents = new Map(); // docId -> { url, title, text, tokenCount }
    this.invertedIndex = new Map(); // word -> Map(docId -> termFrequency)
    this.trie = new Trie();
    this.totalDocs = 0;
  }

  buildFromDocuments(docs) {
    this.documents.clear();
    this.invertedIndex.clear();
    this.trie = new Trie();

    for (const doc of docs) {
      const tokens = tokenize(doc.text);
      const termFreq = new Map();

      for (const word of tokens) {
        termFreq.set(word, (termFreq.get(word) || 0) + 1);
        this.trie.insert(word);
      }

      this.documents.set(doc.id, {
        url: doc.url,
        title: doc.title,
        text: doc.text,
        tokenCount: tokens.length,
      });

      for (const [word, freq] of termFreq) {
        if (!this.invertedIndex.has(word)) {
          this.invertedIndex.set(word, new Map());
        }
        this.invertedIndex.get(word).set(doc.id, freq);
      }
    }

    this.totalDocs = docs.length;
    return {
      documentsIndexed: docs.length,
      uniqueTerms: this.invertedIndex.size,
    };
  }

  idf(word) {
    const docsWithWord = this.invertedIndex.get(word)?.size || 0;
    if (docsWithWord === 0) return 0;
    // +1 smoothing avoids divide-by-zero / log(0)
    return Math.log((this.totalDocs + 1) / (docsWithWord + 1)) + 1;
  }

  search(query, limit = 10) {
    const queryTerms = tokenize(query);
    if (queryTerms.length === 0) return [];

    const scores = new Map(); // docId -> { score, matchedTerms: [{word, tf, idf, contribution}] }

    for (const term of queryTerms) {
      const postings = this.invertedIndex.get(term);
      if (!postings) continue;

      const idfVal = this.idf(term);

      for (const [docId, rawFreq] of postings) {
        const doc = this.documents.get(docId);
        const tf = rawFreq / doc.tokenCount; // normalized term frequency
        const contribution = tf * idfVal;

        if (!scores.has(docId)) {
          scores.set(docId, { score: 0, matchedTerms: [] });
        }
        const entry = scores.get(docId);
        entry.score += contribution;
        entry.matchedTerms.push({
          word: term,
          tf: Number(tf.toFixed(4)),
          idf: Number(idfVal.toFixed(4)),
          contribution: Number(contribution.toFixed(4)),
        });
      }
    }

    const ranked = Array.from(scores.entries())
      .map(([docId, data]) => {
        const doc = this.documents.get(docId);
        return {
          docId,
          title: doc.title,
          url: doc.url,
          snippet: this._buildSnippet(doc.text, queryTerms),
          score: Number(data.score.toFixed(4)),
          matchedTerms: data.matchedTerms.sort((a, b) => b.contribution - a.contribution),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return ranked;
  }

  _buildSnippet(text, queryTerms, radius = 80) {
    const lower = text.toLowerCase();
    let idx = -1;
    for (const term of queryTerms) {
      idx = lower.indexOf(term);
      if (idx !== -1) break;
    }
    if (idx === -1) return text.slice(0, radius * 2) + "...";
    const start = Math.max(0, idx - radius);
    const end = Math.min(text.length, idx + radius);
    return (start > 0 ? "..." : "") + text.slice(start, end).trim() + "...";
  }

  autocomplete(prefix, limit = 6) {
    return this.trie.autocomplete(prefix.toLowerCase(), limit);
  }

  stats() {
    return {
      totalDocs: this.totalDocs,
      uniqueTerms: this.invertedIndex.size,
    };
  }

  // Builds a TF-IDF weighted vector { term: weight } for one document,
  // by reading straight from the inverted index postings.
  _vectorFor(docId) {
    const doc = this.documents.get(docId);
    if (!doc) return {};
    const vec = {};
    for (const [term, postings] of this.invertedIndex) {
      if (postings.has(docId)) {
        const tf = postings.get(docId) / doc.tokenCount;
        vec[term] = tf * this.idf(term);
      }
    }
    return vec;
  }

  static _cosineSimilarity(vecA, vecB) {
    let dot = 0, normA = 0, normB = 0;
    for (const term in vecA) {
      normA += vecA[term] ** 2;
      if (vecB[term]) dot += vecA[term] * vecB[term];
    }
    for (const term in vecB) normB += vecB[term] ** 2;
    if (normA === 0 || normB === 0) return 0;
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  // "Notes similar to this one" — cosine similarity over TF-IDF vectors.
  // This is the same core idea as content-based recommendation systems.
  relatedDocs(docId, limit = 4) {
    const targetVec = this._vectorFor(docId);
    const scored = [];
    for (const otherId of this.documents.keys()) {
      if (otherId === docId) continue;
      const sim = SearchIndex._cosineSimilarity(targetVec, this._vectorFor(otherId));
      if (sim > 0) scored.push({ docId: otherId, similarity: Number(sim.toFixed(4)) });
    }
    return scored.sort((a, b) => b.similarity - a.similarity).slice(0, limit);
  }
}

module.exports = SearchIndex;
