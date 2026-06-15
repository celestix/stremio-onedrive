function numberVariants(n: number): string[] {
  const raw = String(n);
  const padded = raw.padStart(2, "0");
  return raw === padded ? [raw] : [raw, padded];
}

/** Build boundary-anchored regexes for all common SxxExx-style formats. */
export function episodeMatches(name: string, season: number, episode: number): boolean {
  const seasons = numberVariants(season);
  const episodes = numberVariants(episode);
  for (const s of seasons) {
    for (const e of episodes) {
      const sep = "[ ._-]?";
      const cores = [
        `s${s}e${e}`,
        `s${s}\\.e${e}`,
        `s${s}${sep}e${e}`,
        `s${s}_e${e}`,
        `s${s}${sep}ep${e}`,
        `${s}x${e}`,
        `season${sep}${s}${sep}episode${sep}${e}`,
      ];
      for (const core of cores) {
        const re = new RegExp(`(?<![A-Za-z0-9])(?:${core})(?![A-Za-z0-9])`, "i");
        if (re.test(name)) return true;
      }
    }
  }
  return false;
}
