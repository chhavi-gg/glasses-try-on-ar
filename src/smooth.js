// Steady when the head is still, quick when it moves: the more the reading has
// changed, the more of it we accept. This hides camera noise without adding lag.
export function blend(change, still, moving, seconds) {
  const t = Math.min(1, Math.max(0, (change - still) / (moving - still)));
  const rate = 6 + t * 54;
  return 1 - Math.exp(-rate * seconds);
}
