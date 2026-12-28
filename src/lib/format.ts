const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** 812200 becomes "812.2K". */
export const count = (n: number) => compact.format(n);

/** 187.4 becomes "187x", 6.52 becomes "6.5x". */
export const times = (n: number) => `${n >= 10 ? Math.round(n).toLocaleString("en-US") : n.toFixed(1)}x`;
