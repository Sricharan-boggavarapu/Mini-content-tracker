export default function LoadingSpinner({ label = "Loading" }) {
  return (
    <div className="inline-flex items-center gap-3 text-sm font-semibold text-slate-600">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
      {label}
    </div>
  );
}
