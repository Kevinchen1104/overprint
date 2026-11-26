# Overprint

An offline reader for impact-printer files. Open **index.html** in a browser. Choose **Python help page**, or try the **Night shift ticket** to inspect the ambiguous locker number. Click a byte in the strike history and step forward to see which mark landed next.

Open a local ASCII file up to 32 KiB, or use either built-in sample. The orange cell is the selection. The green bar marks where the next glyph will land. Use the arrow keys when the paper has focus, or use **Next layered cell** to move between overstrikes. **Export text** saves the full transcription at any replay position. Overprint makes no network requests.

## What the reader keeps

An impact printer can hit the same spot twice. Two identical strikes usually produce bold. An underscore and a character produce an underlined letter. For the sequence capital O, backspace, zero, Overprint keeps both original marks and exports **⟦O│0⟧**. A space moves the head without erasing ink. On this reader, a line feed starts a new line at the left margin. Tabs move to eight-column stops. Unsupported control sequences and non-ASCII bytes produce an error before replacing the current file.

## Reproduce

Open the local HTML directly, or serve this directory as a static site. The reader itself has no installation or build step.

- Run `node --test test.cjs readings.test.cjs byte.test.cjs` for the parser, replay and search checks. The search oracle enumerates all possible readings of 625 short print jobs and compares 8,125 query results.
- Run `python reference/make_sample.py` with CPython 3.14 to regenerate the original class help page and its independent plaintext.
- Run `python make-samples.py` to refresh the offline sample bundle after changing either fixture.

## Searching a damaged document

On the night shift ticket, search for `07`, then `O7`. Both point to the same locker. A match that depends on a conflicting character identifies its column. The inspector links to the byte for each strike. Searches use the completed proof, include overlaps, and never join separate lines.

## Built with Kiro

Kiro CLI implemented the alternate-readings search in `readings.js`. The first response used a second interpretation routine. After we supplied the existing parser contract, Kiro revised the search to share the exact glyph policy used by the inspector. This matters for a literal underscore, an underlined letter, and two strikes differing only by case. The original brief and the refinement prompt are in `.kiro/specs/alternate-readings/`; the project steering is in `.kiro/steering/`. The interface, parser, original examples, integration and independent tests were prepared with Codex.

Kiro also designed and implemented the byte inspector in `press.js`. Strike history and replay show the English character name and hexadecimal byte, so Capital O (0x4F) and Digit zero (0x30) remain distinguishable in any font. The original prompt, refinement prompt, Kiro requirements, design and examples are in `.kiro/specs/byte-evidence/`.
