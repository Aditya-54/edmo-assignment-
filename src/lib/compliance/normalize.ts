const ZERO_WIDTH_REGEX = /[\u200B-\u200D\uFEFF\u00AD]/g;

export function normalizeForMatching(input: string): string {
  return input
    .normalize("NFKC")
    .replace(ZERO_WIDTH_REGEX, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeLeetspeak(input: string): string {
  return normalizeForMatching(input)
    .toLowerCase()
    .replace(/[0]/g, "o")
    .replace(/[1!]/g, "i")
    .replace(/[3]/g, "e")
    .replace(/[4@]/g, "a")
    .replace(/[5$]/g, "s")
    .replace(/[7]/g, "t")
    .replace(/([a-z])\s+(?=[a-z](?:\s|$))/g, "$1"); // only collapses spaced single letters cautiously
}

export function collapseSpacedLetters(input: string): string {
  // Strip zero-width chars and normalize Unicode first, but preserve multi-space
  // boundaries so two consecutive spaced words ("g u a r a n t e e d  j o b")
  // stay separated as "guaranteed job".
  const cleaned = input
    .normalize("NFKC")
    .replace(ZERO_WIDTH_REGEX, "")
    .toLowerCase();

  return cleaned
    .replace(/\b(?:[a-z][ \t]){2,}[a-z]\b/g, (match) =>
      match.replace(/[ \t]+/g, "")
    )
    .replace(/\s+/g, " ")
    .trim();
}
