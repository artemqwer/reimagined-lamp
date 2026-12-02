import BrandLogo from "@/components/BrandLogo";

// Split-screen auth shell: brand story on the left, form on the right.
// Collapses to a single centered column on phones.
const FEATURES = [
  {
    title: "Every source, one view",
    body: "Google Ads, Meta, GA4 and Shopify blended into a single revenue picture.",
  },
  {
    title: "AI analyst included",
    body: "Ask questions in plain English — get answers grounded in your own numbers.",
  },
  {
    title: "Goals that watch themselves",
    body: "Watchtower flags anomalies the moment a metric drifts off plan.",
  },
];

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell min-h-dvh flex">
      {/* Brand panel */}
      <aside className="hidden lg:flex w-[44%] max-w-[640px] shrink-0 relative overflow-hidden flex-col justify-between border-r border-[var(--border)] bg-surface">
        <div className="relative p-10">
          <BrandLogo />
        </div>

        <div className="relative px-10 pb-8">
          <h2 className="text-[26px] font-bold text-zinc-100 leading-tight max-w-[380px]">
            Know exactly where the money goes.
          </h2>
          <p className="mt-2 text-[14px] text-zinc-500 max-w-[380px]">
            Spend, revenue and ROAS for your whole store — without stitching five exports together.
          </p>
          <ul className="mt-8 space-y-5">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex gap-3.5 max-w-[400px]">
                <span className="mt-0.5 shrink-0 w-6 h-6 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-[var(--brand-fg)]">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M2 6l3 3 5-5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-zinc-200">{f.title}</p>
                  <p className="text-[13px] text-zinc-500 leading-snug">{f.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative px-10 pb-6 text-[11px] text-zinc-600">
          © {new Date().getFullYear()} MetricForge
        </p>
      </aside>

      {/* Form column */}
      <main className="min-w-0 flex-1 flex flex-col items-center justify-center px-4 py-7 sm:px-6 sm:py-10 page-fade">
        <div className="lg:hidden mb-5">
          <BrandLogo />
        </div>
        <div className="max-w-full w-full flex flex-col items-center">{children}</div>
      </main>
    </div>
  );
}
