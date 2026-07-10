// BFS Crawler — starts from seed URLs and explores outward, level by level,
// exactly like BFS on a graph where pages are nodes and links are edges.

const axios = require("axios");
const cheerio = require("cheerio");
const { URL } = require("url");

async function fetchPage(url) {
  const res = await axios.get(url, {
    timeout: 8000,
    headers: { "User-Agent": "Mozilla/5.0 (SearchEngineBot/1.0)" },
  });
  return res.data;
}

function extractTextAndLinks(html, baseUrl) {
  const $ = cheerio.load(html);
  $("script, style, nav, footer").remove();

  const title = $("title").text().trim() || baseUrl;
  const text = $("body").text().replace(/\s+/g, " ").trim();

  const links = new Set();
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    try {
      const abs = new URL(href, baseUrl).href.split("#")[0];
      if (abs.startsWith("http")) links.add(abs);
    } catch (_) {
      /* ignore malformed links */
    }
  });

  return { title, text, links: Array.from(links) };
}

/**
 * BFS crawl starting from seedUrls.
 * @param {string[]} seedUrls
 * @param {number} maxPages - hard cap so we never crawl forever
 * @param {boolean} sameDomainOnly - restrict crawl to the seed's domain
 */
async function crawl(seedUrls, maxPages = 30, sameDomainOnly = true, onProgress = () => {}) {
  const visited = new Set();
  const queue = [...seedUrls]; // BFS queue
  const documents = []; // { id, url, title, text }
  const allowedHosts = new Set(seedUrls.map((u) => new URL(u).host));

  let id = 0;

  while (queue.length > 0 && documents.length < maxPages) {
    const url = queue.shift(); // FIFO -> breadth-first
    if (visited.has(url)) continue;
    visited.add(url);

    try {
      const html = await fetchPage(url);
      const { title, text, links } = extractTextAndLinks(html, url);

      if (text.length > 50) {
        documents.push({ id: id++, url, title, text });
        onProgress({ crawled: documents.length, total: maxPages, url });
      }

      for (const link of links) {
        if (visited.has(link)) continue;
        if (sameDomainOnly && !allowedHosts.has(new URL(link).host)) continue;
        queue.push(link);
      }
    } catch (err) {
      // dead link / blocked / timeout — skip and continue BFS
      continue;
    }
  }

  return documents;
}

module.exports = { crawl };
