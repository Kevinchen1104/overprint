# Overprint reference material

Overprint is a proposed entry for the Kiroween Resurrection category. A text file produced for an impact printer can contain several impressions in one column. A display should let a reader replay those strikes, recover searchable text, and inspect ambiguous cells such as a capital O struck again with a zero.

Run `python make_sample.py` to regenerate both samples. CPython's own pydoc text renderer produces the overstrikes for an original class. Its plain renderer independently produces the expected searchable text for this case. Both outputs contain ASCII. The original source and eight hand-written control sequences are separate from the planned app.

Each entry in `examples.json` describes the printable impressions in each cell, in input order. Empty objects are unmarked columns. The margin clamps a backspace at column one. Default tab stops are eight columns apart. A carriage return moves to the start of the current line. This format can preserve conflicting glyphs even when an export needs to choose how to show them.

The initial local app can replay the stream, inspect linked byte offsets, distinguish ambiguous cells and export the plaintext. These fixtures were prepared with Codex and CPython independently of that parser.
