import type { CategorySummary } from "@/lib/optimizerCategories";

export function bandFor(score: number) {
  if (score >= 80) return { label: "Excellent", color: "#76e0b4" };
  if (score >= 60) return { label: "Good", color: "#edc87f" };
  if (score >= 40) return { label: "Fair", color: "#f3a670" };
  return { label: "Critical", color: "#efa096" };
}

export default function HealthBreakdown({ categories }: { categories: CategorySummary[] }) {
  const scored = categories
    .filter((category) => category.quietReason !== "no_rows")
    .sort((a, b) => a.score - b.score);
  const unavailable = categories.length - scored.length;

  return (
    <section className="card-elevate ai-health-ledger">
      <header className="report-section-heading">
        <div>
          <h2>Area scores</h2>
          <p>Areas with lower scores appear first.</p>
        </div>
      </header>
      {scored.length > 0 ? (
        <ul>
          {scored.map((category) => {
            const band = bandFor(category.score);
            return (
              <li key={category.key}>
                <span>
                  <strong>{category.label}</strong>
                  <small>
                    {category.count} {category.count === 1 ? "finding" : "findings"}
                  </small>
                </span>
                <span className="ai-score-value" style={{ color: band.color }}>
                  <strong>{category.score}/100</strong>
                  <small>{band.label}</small>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-4 pb-3 text-[12px] text-zinc-400">No area has enough data for a score.</p>
      )}
      {unavailable > 0 && (
        <p className="px-4 py-3 text-[11px] text-zinc-400">
          {unavailable} {unavailable === 1 ? "area had" : "areas had"} no data in this period.
        </p>
      )}
    </section>
  );
}
