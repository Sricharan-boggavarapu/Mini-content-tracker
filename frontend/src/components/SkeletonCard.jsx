export default function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 h-6 w-24 rounded-full bg-slate-200" />
      <div className="space-y-3">
        <div className="h-5 rounded bg-slate-200" />
        <div className="h-5 w-4/5 rounded bg-slate-200" />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="h-4 rounded bg-slate-200" />
        <div className="h-4 rounded bg-slate-200" />
        <div className="h-4 rounded bg-slate-200" />
      </div>
    </div>
  );
}
