// Trie (Prefix Tree) — used for instant autocomplete suggestions.
// Every word from the crawled corpus is inserted here letter by letter.
// Lookup for a prefix is O(L) where L = length of the prefix, independent
// of how many documents/words exist in the index.

class TrieNode {
  constructor() {
    this.children = new Map(); // char -> TrieNode
    this.isEndOfWord = false;
    this.frequency = 0; // how often this word appears across the corpus
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  insert(word) {
    let node = this.root;
    for (const ch of word) {
      if (!node.children.has(ch)) {
        node.children.set(ch, new TrieNode());
      }
      node = node.children.get(ch);
    }
    node.isEndOfWord = true;
    node.frequency += 1;
  }

  // Returns up to `limit` most-frequent words that start with `prefix`
  autocomplete(prefix, limit = 6) {
    let node = this.root;
    for (const ch of prefix) {
      if (!node.children.has(ch)) return [];
      node = node.children.get(ch);
    }

    const results = [];
    this._collect(node, prefix, results);

    return results
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, limit)
      .map((r) => r.word);
  }

  _collect(node, prefix, results) {
    if (node.isEndOfWord) {
      results.push({ word: prefix, frequency: node.frequency });
    }
    for (const [ch, child] of node.children) {
      this._collect(child, prefix + ch, results);
    }
  }
}

module.exports = Trie;
