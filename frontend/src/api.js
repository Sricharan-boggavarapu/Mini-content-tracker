export const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (!response.ok) {
    let message = "Something went wrong.";
    try {
      const data = await response.json();
      message = data.detail || data.message || message;
    } catch {
      message = response.statusText || message;
    }
    throw new Error(message);
  }
  return response.json();
}

export function searchArticles(keyword, filters = {}) {
  return request("/api/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      keyword,
      sort_by: filters.sortBy || "latest",
      date_range: filters.dateRange || "all",
    }),
  });
}

export function getArticles() {
  return request("/api/articles");
}

export function getStarredArticles() {
  return request("/api/starred");
}

export function starArticle(article) {
  return request("/api/articles/star", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(article),
  });
}

export function getImages() {
  return request("/api/images");
}

export function uploadImage(formData) {
  return request("/api/images", {
    method: "POST",
    body: formData,
  });
}
