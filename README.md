# ANNE-sc

ANNE-sc (Automated Annotation using Networks and Evidence for Single Cells) is a human skin marker atlas. It links reported cell and subtype markers to study records and records where evidence is sparse or depends on a particular tissue, assay, or cohort.

## Build the atlas data

Run this command from the repository root with Python 3.10 or later. The build uses the frozen source files in this checkout and regenerates SQLite, PostgreSQL SQL, CSV exports, and the offline atlas pages. For data exports alone, run `python build.py --data-only`.

```sh
python build.py
```

Start with `markers.csv` for broad labels, `subtype_guide.csv` for subtype panels, and `bibliography.csv` for study provenance. `audit.csv` connects individual marker associations to their source and assay. See [architecture](ARCHITECTURE.md) and [marker scoring and review methods](METHODS.md).

Marker rankings are research guidance. Check the original studies, tissue context, and independent samples before assigning labels. A gene missing from a truncated marker list supplies no negative evidence.

## Browse the offline atlas

After building, open `Explore.html` in a browser. Search by gene name or filter by cell, study, and evidence type. `Subtypes.html` opens the lineage and panel filters, `Studies.html` opens the study library, and `Biology.html` opens the cell connections view. The generated pages embed their data and work directly from disk. Opening a linked paper or external database requires internet access.

## Configure the optional local model

Chat and the model-backed advisor use local model files that each installation obtains separately. The Windows x64 setup below applies once the chat and advisor code is present in your checkout.

1. Use Python 3.11 and install the runtime prerequisites with `python -m pip install numpy scikit-learn jinja2 typing-extensions`.
2. Run `python setup-local-ai.py` from the repository root. It installs the CPU runtime and fetches and verifies the pinned model and retrieval encoder files. By default it selects Qwen3 4B Instruct. Allow about 2.5 GB for the GGUF file plus additional space for dependencies.
3. Run `python build.py`, then start the local service with `Start ANNE.cmd`. Open `http://127.0.0.1:8770/Annotate.html` for chat or `http://127.0.0.1:8770/Advisor.html` for the advisor.

For the supported Qwen2.5 3B alternative, set `$env:ANNE_MODEL = '3b'` in PowerShell before setup and keep it set when launching the service from that session. The default is `4b`. The installer expects the exact pinned GGUF checksum for each option. The local server loads the selected file and uses the bundled study database for evidence retrieval.
