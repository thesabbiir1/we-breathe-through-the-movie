const FEEDS = [
  { name: "Variety", url: "https://variety.com/v/film/feed/" },
  { name: "Deadline", url: "https://deadline.com/v/film/feed/" },
  { name: "The Hollywood Reporter", url: "https://www.hollywoodreporter.com/c/movies/feed/" },
  { name: "IndieWire", url: "https://www.indiewire.com/feed/" },
  { name: "The Guardian", url: "https://www.theguardian.com/film/rss" },
  { name: "/Film", url: "https://www.slashfilm.com/feed/" },
  { name: "ComingSoon", url: "https://www.comingsoon.net/feed" },
  { name: "Collider", url: "https://collider.com/feed/" },
  { name: "FirstShowing", url: "https://www.firstshowing.net/feed/" }
];

function decode(value = "") {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}
function tag(block, names) {
  for (const name of names) {
    const re = new RegExp("<(?:[\\w.-]+:)?"+name+"\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?"+name+"\\s*>", "i");
    const match = block.match(re);
    if (match) return decode(match[1].trim());
  }
  return "";
}
function cleanText(html = "") {
  return decode(html.replace(/<script[\\s\\S]*?<\\/script>/gi, " ").replace(/<style[\\s\\S]*?<\\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\\s+/g, " ")).trim();
}
function parseItems(xml, source) {
  const blocks = [...xml.matchAll(/<(item|entry)\\b[^>]*>([\\s\\S]*?)<\\/\\1>/gi)].map(m => m[2]);
  return blocks.map(block => {
    const title = cleanText(tag(block, ["title"]));
    let link = tag(block, ["link", "guid"]);
    if (!link) {
      const href = block.match(/<link\\b[^>]*href=["']([^"']+)["']/i);
      if (href) link = href[1];
    }
    const description = tag(block, ["description", "summary", "content:encoded", "content"]);
    const image = (block.match(/<(?:media:)?(?:content|thumbnail|enclosure)\\b[^>]*(?:url|href)=["']([^"']+)["']/i) || [])[1]
      || (description.match(/<img\\b[^>]*src=["']([^"']+)["']/i) || [])[1] || "";
    const date = tag(block, ["pubDate", "published", "updated", "dc:date"]);
    const excerpt = cleanText(description).slice(0, 300);
    if (!title || !/^https?:\\/\\//i.test(link)) return null;
    return { title, link, source, date: date || null, excerpt, image };
  }).filter(Boolean);
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const results = await Promise.allSettled(FEEDS.map(async feed => {
    const response = await fetch(feed.url, { headers: { "user-agent": "CINEVERSE Movie News Reader/1.0", "accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*" } });
    if (!response.ok) throw new Error("Feed unavailable");
    return parseItems(await response.text(), feed.name);
  }));
  const articles = [];
  const failedSources = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") articles.push(...result.value);
    else failedSources.push(FEEDS[index].name);
  });
  const seen = new Set();
  const unique = articles.filter(article => {
    const key = article.link.replace(/#.*$/, "").replace(/\\/$/, "").toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key); return true;
  }).sort((a, b) => (Date.parse(b.date || "") || 0) - (Date.parse(a.date || "") || 0));
  res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=3600");
  res.setHeader("Access-Control-Allow-Origin", "*");
  return res.status(200).json({ articles: unique.slice(0, 150), sources: FEEDS.map(f => f.name), failedSources, updatedAt: new Date().toISOString(), total: unique.length });
}
