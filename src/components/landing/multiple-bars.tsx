import { count, times } from "@/lib/format";

/** A creator's usual views next to the breakout's, drawn to scale. */
export function MultipleBars({ usual, plays }: { usual: number; plays: number }) {
  return (
    <dl className="grid gap-3 text-[15px]">
      <div>
        <dt className="mb-1.5 flex justify-between gap-4 text-muted">
          Usual video <span className="tabular-nums">{count(usual)} views</span>
        </dt>
        <dd className="h-5 rounded-md bg-tile">
          <div className="h-full min-w-1.5 rounded-md bg-ink" style={{ width: `${(usual / plays) * 100}%` }} />
        </dd>
      </div>
      <div>
        <dt className="mb-1.5 flex justify-between gap-4 text-muted">
          This video <span className="font-medium text-ink tabular-nums">{count(plays)} views, {times(plays / usual)}</span>
        </dt>
        <dd className="h-5 rounded-md bg-main" />
      </div>
    </dl>
  );
}
