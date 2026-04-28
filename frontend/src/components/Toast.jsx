import { CheckCircle2, XCircle } from "lucide-react";

export default function Toast({ toast }) {
  if (!toast) return null;
  const isError = toast.type === "error";
  const Icon = isError ? XCircle : CheckCircle2;

  return (
    <div className="fixed right-4 top-4 z-50 animate-bounce rounded-xl border border-slate-200 bg-white p-4 shadow-soft">
      <div className="flex items-center gap-3">
        <Icon className={`h-5 w-5 ${isError ? "text-red-500" : "text-emerald-500"}`} />
        <p className="text-sm font-semibold text-slate-800">{toast.message}</p>
      </div>
    </div>
  );
}
