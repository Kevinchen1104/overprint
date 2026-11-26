/* Search implementation by Kiro CLI. See .kiro/specs/alternate-readings/. */
function findReadings(doc, query, interpret) {
  if (
    typeof query !== "string" ||
    query.length < 1 ||
    query.length > 64 ||
    !doc ||
    !Array.isArray(doc.lines) ||
    !Array.isArray(doc.extents)
  ) return [];

  for (let i = 0; i < query.length; i++) {
    const cp = query.charCodeAt(i);
    if (cp < 0x20 || cp > 0x7e) return [];
  }

  const qLow = query.toLowerCase();
  const results = [];

  for (let row = 0; row < doc.lines.length; row++) {
    const width = doc.extents[row] ?? 0;
    if (width < query.length) continue;

    const lineMap = doc.lines[row];

    // Build a column cache once per row: only occupied columns get an entry.
    // Each entry stores the folded Set for fast matching and the kind for
    // ambiguity reporting. Blank columns (absent from the map) stay undefined.
    const cache = new Array(width); // sparse; undefined = blank
    lineMap.forEach((strikes, col) => {
      if (col < 0 || col >= width) return;
      const { choices, mark, kind } = interpret(strikes);
      // choices holds non-underscore glyphs; mark is set for pure-underscore cells.
      const glyphs = choices.length > 0 ? choices : (mark ? [mark] : []);
      if (glyphs.length === 0) return;
      const folded = new Set(glyphs.map(ch => ch.toLowerCase()));
      cache[col] = { folded, kind };
    });

    const limit = width - query.length;
    for (let col = 0; col <= limit; col++) {
      // Check all columns before allocating ambiguousColumns.
      let ok = true;
      for (let qi = 0; qi < query.length; qi++) {
        const entry = cache[col + qi];
        if (query[qi] === " ") {
          // A space in the query requires no ink at this column.
          if (entry !== undefined) { ok = false; break; }
        } else {
          if (entry === undefined || !entry.folded.has(qLow[qi])) { ok = false; break; }
        }
      }
      if (!ok) continue;

      // Window matched; now collect ambiguous columns.
      const ambiguousColumns = [];
      for (let qi = 0; qi < query.length; qi++) {
        if (query[qi] !== " " && cache[col + qi].kind === "conflict") {
          ambiguousColumns.push(col + qi);
        }
      }
      results.push({ row, col, length: query.length, ambiguousColumns });
    }
  }

  return results;
}
if (typeof module !== "undefined" && module.exports) module.exports = findReadings;
