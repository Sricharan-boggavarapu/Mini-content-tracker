import { ImagePlus, Library, Search, Star } from "lucide-react";

const tabs = [
  { id: "search", label: "Keyword Search", icon: Search },
  { id: "articles", label: "Stored Articles", icon: Library },
  { id: "starred", label: "Starred", icon: Star },
  { id: "images", label: "Image Upload", icon: ImagePlus },
];

export default function TabNavigation({ activeTab, onChange }) {
  return (
    <nav className="grid gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm md:grid-cols-4">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-all duration-200 ${
              isActive
                ? "bg-blue-600 text-white shadow-md"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
