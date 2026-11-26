"""Produce a real overstrike document and an independently rendered plain copy."""
from pathlib import Path
import pydoc


class PrintJob:
    """A proof sheet for a community print shop."""

    def reprint(self, line: int, copies: int = 1):
        """Print the requested line again while preserving its first impression."""

    def advance(self, lines: int = 1):
        """Advance the paper before the next impression."""


if __name__ == "__main__":
    folder = Path(__file__).resolve().parent
    embossed = pydoc.render_doc(PrintJob, renderer=pydoc.TextDoc())
    plain = pydoc.render_doc(PrintJob, renderer=pydoc.plaintext)
    assert "\b" in embossed and pydoc.plain(embossed) == plain
    (folder / "print-job.overstrike").write_bytes(embossed.encode("ascii"))
    (folder / "print-job.txt").write_bytes(plain.encode("ascii"))
    print(f"{len(embossed.encode('ascii'))} bytes, {embossed.count(chr(8))} backspaces")
