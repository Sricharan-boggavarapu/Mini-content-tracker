import { Archive, ImagePlus, SearchX } from "lucide-react";

const iconMap = {
  search: SearchX,
  articles: Archive,
  images: ImagePlus,
};

export default function EmptyState({ type = "search", title, description }) {
  const Icon = iconMap[type] || SearchX;

  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
      <div className="mb-5 rounded-2xl bg-slate-100 p-5 text-blue-600">
        <Icon className="h-10 w-10" />
      </div>
      <h3 className="text-xl font-semibold text-slate-950">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}
