export function formatDate(value) {
  if (!value) return "Unknown time";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function normalizeTags(tags = "") {
  return tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function getArticleTime(article) {
  const time = new Date(article.created_at || article.fetched_at || 0).getTime();
  return Number.isNaN(time) ? 0 : time;
}

export function matchesDateRange(article, range) {
  if (range === "all") return true;
  const days = {
    day: 1,
    week: 7,
    month: 30,
    year: 365,
  };
  const cutoff = Date.now() - (days[range] || 0) * 24 * 60 * 60 * 1000;
  return getArticleTime(article) >= cutoff;
}

export function sortArticles(articles, sortBy) {
  return [...articles].sort((a, b) => {
    if (sortBy === "points") return (b.points || 0) - (a.points || 0);
    if (sortBy === "comments") return (b.num_comments || 0) - (a.num_comments || 0);
    return getArticleTime(b) - getArticleTime(a);
  });
}
