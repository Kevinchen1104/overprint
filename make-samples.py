"""Bundle the two built-in samples so the reader also runs from a local file."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent
def heavy(text):
    return "".join(c + "\b" + c if c != " " else c for c in text)

ticket = "\n".join([
    heavy("NIGHT SHIFT") + "  /  DISPATCH COPY",
    "------------------------------------------",
    "Depot         Gull Point",
    "Route         North quay to Beacon Wharf",
    "Departure     04:20",
    "Locker        O\b0" + "7",
    "Cargo         Replacement signal lamps",
    "",
    "Released by   " + "_\bM_\bR",
    "",
    "Check the locker number against the ledger.",
])
samples = {
    "ticket": {"name":"night-shift.prn", "source":ticket},
    "pydoc": {"name":"print-job.overstrike", "source":(root/"reference"/"print-job.overstrike").read_bytes().decode("ascii")},
}
(root/"samples.js").write_text("window.OverprintSamples = " + json.dumps(samples, indent=2) + ";\n", encoding="utf-8")
