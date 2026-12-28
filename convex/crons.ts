import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.weekly(
  "refresh the niches in the studio",
  { dayOfWeek: "monday", hourUTC: 5, minuteUTC: 0 },
  internal.niches.refreshAll,
);

export default crons;
