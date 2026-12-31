# Workflow advisor and Ask ANNE

Build the app with `python build.py`, start `python local/server.py`, and open the advisor at `http://127.0.0.1:8770/Advisor.html`. The advisor explains how input type, tissue, reference coverage, and label depth affect its shortlist. Use **Send to Annotate** to carry eligible methods into a local analysis. The generated `web/dist/Advisor.html` also provides the rules and references offline.

On the loopback page, **Prioritize a check** asks the local model to select a supported follow-up from the curated evidence. **Compare top methods** asks it for a second opinion on compatible workflows. These responses inform review. The eligible methods and run settings still control execution.

## Ask ANNE

Open **Ask ANNE** on a loopback page to ask about a study, marker, method, or current result. The browser sends page context, recent turns, and a bounded run summary when you ask about an annotation. The server retrieves relevant evidence and uses the selected local model to generate a reply. Open the retrieved records and check whether they support the response. Chat history stays in memory by default. Enable **Save conversations in this browser** if you want to resume them later.

## Local model configuration

Follow the [README setup](../README.md#configure-the-optional-local-model). The model directory can be `local/.model-cache/` or the directory set by `ANNE_MODEL_DIR`. It contains `llm14/4b.gguf` (default) or `llm14/3b.gguf`, the encoder at `llm13/encoder.onnx`, its vocabulary at `llm13/vocab.txt`, and the CPU wheel installation in `cpu12/`. Run `python local/setup-local-ai.py --verify-only` to check an existing installation. The local service also verifies the selected GGUF checksum when it loads the model.

Model sources and pinned revisions are recorded in [`local/models14.py`](../local/models14.py) and [`local/setup-local-ai.py`](../local/setup-local-ai.py). The two generation options are [Qwen3 4B Instruct 2507 GGUF](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF) and [Qwen2.5 3B Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF). Semantic retrieval uses [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2).
