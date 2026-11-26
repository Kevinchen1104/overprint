---
inclusion: always
---
# Preserve physical evidence

Overprint reads original impact-printer byte streams for archivists. The printable interval is ASCII 32–126. BS moves the carriage left without crossing the margin, CR returns to column one, LF starts a new line at column one, and HT advances to the next eight-column stop. A space advances without depositing ink.

Keep the source immutable. Treat time in bytes consumed: at time 0 the page is blank. A cell can contain repeated letters, an underscore below a letter, or genuinely different strikes. Preserve byte addresses and strike order, including when rendering an incomplete prefix.

When a search matches one possible reading of a conflict, the UI must identify the ambiguous cell. A search that combines characters at different times or returns an impossible column sequence is misleading. Keep search and export local, offline, and keyboard accessible. Never send an imported print stream to a server.

The eight small cases in reference/examples.json are acceptance fixtures. The CPython-generated print-job.overstrike and the independent print-job.txt plaintext are a separate regression pair. Changes to searching must also work when an input line contains a literal underscore or an untouched space.

Codex and Kuan-Lun Chen's project supplied this steering document. Record actual Kiro work separately when it occurs.
