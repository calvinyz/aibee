# blockgen

Compilation service that converts Python source files and Jupyter notebooks into executable Blockly block graphs.

## The problem

Python is imperative and text-based. Blockly is a visual, graph-based representation. Translating between the two isn't a formatting problem — it requires analyzing program structure at a semantic level and mapping it to a completely different execution model. No general-purpose tool handles this, particularly for the ML/data science subset of Python that AIBEE targets.

## What it does

Takes a `.py` or `.ipynb` file and returns a structured block graph that the workspace can render and execute. Also available as an MCP tool, so AI agents in the workspace can trigger block compilation directly.

## Stack

- **Python, FastAPI** — compilation service + REST API
- **FastMCP** — MCP server interface
- **PostgreSQL** — block definition catalog