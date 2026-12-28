const COLORS = ["#111110", "#FFC81E", "#E8685F", "#2F6FED", "#1F8A4C", "#F4F3EF"];

const TILES = [
  "M0 0H50A50 50 0 0 1 0 50Z", // quarter circle
  "M0 0H50V50Z", // triangle
  "M25 0A25 25 0 0 1 25 50A25 25 0 0 1 25 0Z", // circle
  "M0 0H50A25 25 0 0 1 0 0Z", // half circle
  "M0 0H25V50H0Z", // bar
];

/** Turns text into a stream of numbers: the same text always gives the same ones. */
function numbersFrom(text: string) {
  let state = 2_166_136_261;
  for (const letter of text) state = Math.imul(state ^ letter.charCodeAt(0), 16_777_619);
  return (below: number) => {
    state = Math.imul(state ^ (state >>> 15), 2_246_822_507);
    state = Math.imul(state ^ (state >>> 13), 3_266_489_909);
    state ^= state >>> 16;
    return (state >>> 0) % below;
  };
}

/** A four-tile pattern drawn from the username, so every username has its own. */
export function Avatar({ username, className }: { username: string; className?: string }) {
  const next = numbersFrom(username);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {[0, 1, 2, 3].map((tile) => {
        const back = next(COLORS.length);
        const front = (back + 1 + next(COLORS.length - 1)) % COLORS.length;
        return (
          <g key={tile} transform={`translate(${(tile % 2) * 50} ${tile > 1 ? 50 : 0})`}>
            {/* A hair wider than its tile, so no seam shows between tiles. */}
            <rect width="50.5" height="50.5" fill={COLORS[back]} />
            <path d={TILES[next(TILES.length)]} fill={COLORS[front]} transform={`rotate(${next(4) * 90} 25 25)`} />
          </g>
        );
      })}
    </svg>
  );
}
