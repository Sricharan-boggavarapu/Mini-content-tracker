import { ExternalLink, Image as ImageIcon, Tags } from "lucide-react";
import { API_BASE } from "../api";
import { formatDate, normalizeTags } from "../utils";

export default function ImageCard({ image }) {
  const src = `${API_BASE}${image.file_path}`;
  const tags = normalizeTags(image.tags);

  return (
    <article className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <a href={src} target="_blank" rel="noreferrer" className="block bg-slate-100">
        <img
          src={src}
          alt={image.title}
          className="h-52 w-full object-cover transition-all duration-200 group-hover:scale-105"
        />
      </a>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-950">{image.title}</h3>
            <p className="mt-1 inline-flex items-center gap-2 text-sm text-slate-600">
              <ImageIcon className="h-4 w-4 text-slate-400" />
              {image.source || "Unknown source"}
            </p>
          </div>
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg p-2 text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-blue-600"
            title="Open full image"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>

        {tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
              >
                <Tags className="h-3.5 w-3.5" />
                {tag}
              </span>
            ))}
          </div>
        )}

        <p className="mt-5 text-xs font-medium uppercase tracking-wide text-slate-400">
          {formatDate(image.uploaded_at)}
        </p>
      </div>
    </article>
  );
}
