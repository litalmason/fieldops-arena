/* ============================================================
   Dispatch Rush · Arena — configuration
   ------------------------------------------------------------
   To go LIVE (shared leaderboard + "who's playing now" across
   every device), create a FREE Supabase project (no credit card)
   and paste the two public values below. Until then the app runs
   in LOCAL mode (this browser only) so you can still try it.

   See README.md for the 2-minute setup.
============================================================ */
window.ARENA_CONFIG = {
  // Paste from Supabase → Project Settings → API
  SUPABASE_URL: "https://scfpqqtssceotgargmfs.supabase.co",       // e.g. "https://abcd1234.supabase.co"
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNjZnBxcXRzc2Nlb3RnYXJnbWZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYwMjUwMDksImV4cCI6MjEwMTYwMTAwOX0.QM1oPKxGVqkQISRth2vL6_rNVlvd-Gg-jWAlM2zBlQQ",  // the public "anon" key (safe to expose)

  // Branding
  EVENT_NAME: "Dispatch Rush · Arena",

  // Optional soft gate: set a word players must enter to post a score.
  // Leave "" to disable. (This is a light deterrent, not real security.)
  EVENT_CODE: "",

  // How many names to show on the Hall of Fame.
  LEADERBOARD_SIZE: 25,
};
