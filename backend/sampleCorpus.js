// Fallback demo corpus — used when no live crawl has been run yet, so the
// search engine is instantly usable. Real crawling (crawler.js) replaces
// this with live-fetched pages when the user runs a crawl from the UI.

module.exports = [
  {
    id: 0,
    url: "https://example.org/dsa/arrays",
    title: "Arrays and Time Complexity",
    text: "An array is a linear data structure that stores elements in contiguous memory. Access by index is O(1). Insertion or deletion at an arbitrary position is O(n) because remaining elements must shift. Arrays are the foundation for more advanced structures like heaps and hash tables.",
  },
  {
    id: 1,
    url: "https://example.org/dsa/graphs",
    title: "Graph Traversal: BFS and DFS",
    text: "Breadth first search explores a graph level by level using a queue, making it ideal for finding shortest paths in unweighted graphs. Depth first search explores as far as possible along a branch using a stack or recursion before backtracking. Both run in O(V+E) time.",
  },
  {
    id: 2,
    url: "https://example.org/dsa/trees",
    title: "Trie Data Structure for Prefix Search",
    text: "A trie, or prefix tree, stores strings character by character across nodes so that words sharing a common prefix share the same path. This makes prefix lookups and autocomplete extremely fast, proportional only to the length of the query, not the number of stored words.",
  },
  {
    id: 3,
    url: "https://example.org/ir/inverted-index",
    title: "Inverted Index in Information Retrieval",
    text: "An inverted index maps every term to the list of documents containing it, the reverse of a normal document-to-word mapping. Search engines build inverted indexes so that looking up which documents contain a word is fast instead of scanning every document for every query.",
  },
  {
    id: 4,
    url: "https://example.org/ir/tfidf",
    title: "Understanding TF-IDF Ranking",
    text: "Term frequency inverse document frequency, or TF-IDF, scores how important a word is to a document within a collection. A word that appears often in one document but rarely across the whole collection gets a high score, which helps rank relevant documents above generic ones.",
  },
  {
    id: 5,
    url: "https://example.org/dsa/hashing",
    title: "Hash Maps and Collision Handling",
    text: "A hash map stores key value pairs and uses a hash function to compute an index into an array of buckets. Average case lookup, insert, and delete are O(1). Collisions, where two keys hash to the same bucket, are handled with chaining or open addressing.",
  },
  {
    id: 6,
    url: "https://example.org/dsa/dp",
    title: "Dynamic Programming Basics",
    text: "Dynamic programming solves problems by breaking them into overlapping subproblems and storing results to avoid recomputation. Two common approaches are top down memoization and bottom up tabulation. Classic examples include the knapsack problem and longest common subsequence.",
  },
  {
    id: 7,
    url: "https://example.org/web/crawling",
    title: "How Web Crawlers Discover Pages",
    text: "A web crawler starts from a set of seed URLs, downloads each page, extracts outgoing links, and adds unvisited links to a queue for future crawling. Using a queue and processing links level by level is a breadth first traversal of the web graph.",
  },
  {
    id: 8,
    url: "https://example.org/dsa/heaps",
    title: "Priority Queues and Heaps",
    text: "A heap is a complete binary tree that satisfies the heap property, where each parent is smaller or larger than its children. Heaps back priority queues, supporting insert and extract minimum or maximum in O(log n) time, and are used in scheduling and graph algorithms like Dijkstra.",
  },
  {
    id: 9,
    url: "https://example.org/ir/ranking",
    title: "Search Ranking Signals Beyond TF-IDF",
    text: "Modern search engines combine TF-IDF or BM25 scores with additional signals such as link popularity, freshness, and click behavior. Ranking is ultimately a weighted combination of many features designed to estimate which document best answers a query.",
  },
];
