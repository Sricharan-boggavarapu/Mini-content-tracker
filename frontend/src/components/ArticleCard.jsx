import { ExternalLink, MessageCircle, Sparkles, Star, ThumbsUp, UserRound } from "lucide-react";
import { formatDate } from "../utils";

export default function ArticleCard({ article, isStarred = false, onStar }) {
  const hnUrl = `https://news.ycombinator.com/item?id=${article.object_id}`;

  return (
    <article className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="mb-4 flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <Sparkles className="h-3.5 w-3.5" />
          {article.fetched_keyword}
        </span>
        <div className="flex items-center gap-1">
          {onStar && (
            <button
              type="button"
              onClick={() => onStar(article)}
              className={`rounded-lg p-2 transition-all duration-200 hover:bg-amber-50 hover:text-amber-500 ${
                isStarred ? "text-amber-500" : "text-slate-400"
              }`}
              title={isStarred ? "Already starred" : "Save to Starred"}
              disabled={isStarred}
            >
              <Star className={`h-4 w-4 ${isStarred ? "fill-current" : ""}`} />
            </button>
          )}
          <a
            className="rounded-lg p-2 text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-blue-600"
            href={hnUrl}
            target="_blank"
            rel="noreferrer"
            title="Open Hacker News discussion"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      <a
        href={article.url || hnUrl}
        target="_blank"
        rel="noreferrer"
        className="line-clamp-3 text-lg font-semibold leading-snug text-slate-950 transition-colors duration-200 hover:text-blue-600"
      >
        {article.title || "Untitled article"}
      </a>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
        <span className="inline-flex items-center gap-2">
          <UserRound className="h-4 w-4 text-slate-400" />
          {article.author || "Unknown"}
        </span>
        <span className="inline-flex items-center gap-2">
          <ThumbsUp className="h-4 w-4 text-emerald-500" />
          {article.points ?? 0} points
        </span>
        <span className="inline-flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-slate-400" />
          {article.num_comments ?? 0} comments
        </span>
      </div>

      <p className="mt-auto pt-5 text-xs font-medium uppercase tracking-wide text-slate-400">
        {formatDate(article.created_at)}
      </p>
    </article>
  );
}
