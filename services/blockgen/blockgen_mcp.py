#!/usr/bin/env python3
"""
MCP (Model Context Protocol) server for code-to-blocks conversion.
This server exposes the blockgen conversion functionality through MCP using FastMCP.
"""

import ast
import json
import logging

from fastmcp import FastMCP

# Local imports
from code_to_blocks import CodeToBlocksConverter
from notebook_to_python import NotebookToPythonConverter
from db_connector import DatabaseConnection

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Create FastMCP server instance
mcp = FastMCP("blockgen-mcp")

# Global instances for converters
db_conn = DatabaseConnection()
notebook_converter = None


def get_fresh_converter() -> CodeToBlocksConverter:
    """Get a fresh converter instance to avoid state pollution between requests."""
    global db_conn
    if db_conn is None:
        db_conn = DatabaseConnection()
    return CodeToBlocksConverter(db_conn)


@mcp.tool()
async def convert_python_to_blocks(code: str) -> str:
    """
    Convert Python code to Blockly blocks format for the AIBEE visual programming environment.
    
    Args:
        code: Python source code to convert to Blockly blocks
        
    Returns:
        JSON string containing converted blocks and any conversion errors
    """
    if not code:
        return json.dumps({"success": False, "error": "No code provided"})

    # Validate Python syntax
    try:
        ast.parse(code)
    except SyntaxError as e:
        return json.dumps({
            "success": False,
            "error": f"Invalid Python syntax: {str(e)}",
            "line": e.lineno if hasattr(e, 'lineno') else None,
            "offset": e.offset if hasattr(e, 'offset') else None
        })

    # Convert the Python code
    try:
        converter = get_fresh_converter()
        blocks_json = converter.convert_source(code)

        result = {
            "success": True,
            "converted_project": {
                "blocks": {
                    "blocks": blocks_json["blocks"],
                    "languageVersion": 0
                },
                "variables": blocks_json["variables"],
            },
            "conversion_errors": blocks_json.get("conversion_errors", []),
            "statistics": {
                "total_blocks": len(blocks_json["blocks"]),
                "total_variables": len(blocks_json["variables"])
            }
        }
        return json.dumps(result, indent=2)
    except (ValueError, TypeError, KeyError, AttributeError) as e:
        logger.error("Conversion failed: %s", str(e), exc_info=True)
        return json.dumps({
            "success": False,
            "error": f"Conversion failed: {str(e)}"
        })


@mcp.tool()
async def convert_notebook_to_blocks(notebook_content: str) -> str:
    """
    Convert a Jupyter notebook (as JSON string) to Blockly blocks format.
    
    Args:
        notebook_content: Jupyter notebook content as JSON string
        
    Returns:
        JSON string containing converted blocks and any conversion errors
    """
    global notebook_converter

    if not notebook_content:
        return json.dumps({
            "success": False,
            "error": "No notebook content provided"
        })

    try:
        # Initialize notebook converter if needed
        if notebook_converter is None:
            notebook_converter = NotebookToPythonConverter()

        # Convert notebook to Python code
        text_content = notebook_converter.convert_notebook_string(
            notebook_content)

        if not text_content.strip():
            return json.dumps({
                "success": False,
                "error": "No code cells found in the notebook"
            })

        # Now convert the Python code to blocks
        return await convert_python_to_blocks(text_content)

    except json.JSONDecodeError as e:
        return json.dumps({
            "success": False,
            "error": f"Invalid Jupyter notebook format: {str(e)}"
        })
    except ValueError as e:
        return json.dumps({
            "success": False,
            "error": f"Notebook conversion error: {str(e)}"
        })
    except (ValueError, TypeError, KeyError, AttributeError) as e:
        logger.error("Notebook conversion failed: %s", str(e), exc_info=True)
        return json.dumps({
            "success": False,
            "error": f"Notebook conversion failed: {str(e)}"
        })


@mcp.tool()
async def validate_python_syntax(code: str) -> str:
    """
    Validate Python code syntax without converting to blocks.
    
    Args:
        code: Python source code to validate
        
    Returns:
        JSON string containing validation results
    """
    if not code:
        return json.dumps({"valid": False, "error": "No code provided"})

    try:
        ast.parse(code)
        return json.dumps({"valid": True, "message": "Python syntax is valid"})
    except SyntaxError as e:
        return json.dumps({
            "valid": False,
            "error": str(e),
            "line": e.lineno if hasattr(e, 'lineno') else None,
            "offset": e.offset if hasattr(e, 'offset') else None,
            "text": e.text if hasattr(e, 'text') else None
        })
    except (ValueError, TypeError) as e:
        return json.dumps({
            "valid": False,
            "error": f"Validation failed: {str(e)}"
        })


if __name__ == "__main__":
    # Run the FastMCP server
    logger.info("Starting FastMCP server...")
    mcp.run(transport="http", host="0.0.0.0", port=8001)
