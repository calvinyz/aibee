import ast
import json
from typing import Dict, Any, List

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from code_to_blocks import CodeToBlocksConverter
from code_to_flex_blocks import CodeToFlexBlocksConverter
from notebook_to_python import NotebookToPythonConverter
from module_to_blocks import ModuleToBlocksConverter
from db_connector import DatabaseConnection, BlocksTable

app = FastAPI(title="Block Conversion API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

db_conn = DatabaseConnection()
# Disable filtering by default for backward compatibility
# Filtering can be enabled per-request via enable_filtering parameter
module_converter = ModuleToBlocksConverter(db_conn, enable_filtering=False)
notebook_converter = NotebookToPythonConverter()


def get_fresh_converter():
    """Get a fresh converter instance to avoid state pollution between requests."""
    return CodeToBlocksConverter(db_conn)


def get_fresh_flex_converter():
    """Get a fresh flex converter instance to avoid state pollution between requests."""
    return CodeToFlexBlocksConverter(db_conn)


@app.post("/importfiletoblocks")
async def upload_file(file: UploadFile = File(...)):
    # Check file extension
    filename = file.filename.lower()
    if not (filename.endswith('.py') or filename.endswith('.ipynb')):
        raise HTTPException(
            status_code=400,
            detail=
            "Only Python files (.py) and Jupyter notebooks (.ipynb) are supported"
        )

    try:
        content = await file.read()

        # Handle Jupyter notebook files
        if filename.endswith('.ipynb'):
            try:
                # Convert notebook to Python code
                notebook_content = content.decode('utf-8')
                text_content = notebook_converter.convert_notebook_string(
                    notebook_content)

                # If conversion results in empty code, raise an error
                if not text_content.strip():
                    raise HTTPException(
                        status_code=400,
                        detail="No code cells found in the notebook")

            except json.JSONDecodeError as e:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid Jupyter notebook format: {str(e)}")
            except ValueError as e:
                raise HTTPException(
                    status_code=400,
                    detail=f"Notebook conversion error: {str(e)}")
        else:
            # Handle regular Python files
            text_content = content.decode('utf-8')

        # Validate Python syntax (but don't remove comments to preserve empty lines)
        try:
            ast.parse(text_content)
        except SyntaxError as e:
            raise HTTPException(
                status_code=400,
                detail=
                f"Invalid Python syntax in {'converted notebook' if filename.endswith('.ipynb') else 'file'}: {str(e)}"
            )

        # Convert the Python code directly using convert_source
        # Use a fresh converter instance to avoid state pollution
        try:
            converter = get_fresh_converter()
            blocks_json = converter.convert_source(text_content)

            content = {
                "success": True,
                "converted_project": {
                    "blocks": {
                        "blocks": blocks_json["blocks"],
                        "languageVersion": 0
                    },
                    "variables": blocks_json["variables"],
                },
                "conversion_errors": blocks_json["conversion_errors"]
            }

            # Output converted_project as a JSON file
            with open("./json/converted.json", "w") as f:
                json.dump(content["converted_project"], f)

            return JSONResponse(content)
        except Exception as e:
            raise HTTPException(status_code=500,
                                detail=f"Conversion failed: {str(e)}")

    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail=
            "File encoding error. Please ensure the file is UTF-8 encoded")
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        raise HTTPException(status_code=500,
                            detail=f"Conversion failed: {str(e)}")


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "Block Conversion API"}


@app.post("/codetoblocks")
async def convert_code(code_input: Dict[str, Any]):
    if "code" not in code_input:
        raise HTTPException(status_code=400,
                            detail="Missing 'code' field in request body")

    code = code_input["code"]

    # Validate Python syntax (but don't remove comments to preserve empty lines)
    try:
        ast.parse(code)
    except SyntaxError as e:
        raise HTTPException(status_code=400,
                            detail=f"Invalid Python syntax: {str(e)}")

    # Convert the Python code directly using convert_source
    # Use a fresh converter instance to avoid state pollution
    try:
        converter = get_fresh_converter()
        blocks_json = converter.convert_source(code)

        return JSONResponse(
            content={
                "success": True,
                "converted_project": {
                    "blocks": {
                        "blocks": blocks_json["blocks"],
                        "languageVersion": 0
                    },
                    "variables": blocks_json["variables"],
                },
                "conversion_errors": blocks_json["conversion_errors"]
            })
    except Exception as e:
        raise HTTPException(status_code=500,
                            detail=f"Conversion failed: {str(e)}")


@app.post("/codetoflexblocks")
async def convert_code_to_flex_blocks(code_input: Dict[str, Any]):
    """
    Convert Python code with AIBEE metadata tags to flex blocks.

    Request body should contain:
    - code: Python code (may include #ab-* metadata tags)

    Returns:
    - status: "success" or "error"
    - project: {blocks, variables} - Blockly project structure
    - flexBlocks: Array of flex block definitions created
    - pyBlockCode: Updated Python code with metadata tags
    - errors: Array of conversion errors/warnings
    """
    if "code" not in code_input:
        raise HTTPException(status_code=400,
                            detail="Missing 'code' field in request body")

    if "userId" not in code_input:
        raise HTTPException(status_code=400,
                            detail="Missing 'userId' field in request body")

    userId = code_input["userId"]
    code = code_input["code"]

    # Note: We don't strictly validate Python syntax here because:
    # 1. AIBEE metadata tags are comments, which are valid Python
    # 2. The converter can handle and report syntax errors gracefully
    # 3. Auto-tagging works even with some syntax issues

    # Convert the Python code using CodeToFlexBlocksConverter
    # Use a fresh converter instance to avoid state pollution
    try:
        converter = get_fresh_flex_converter()
        result = converter.convert_source(code, userId)

        # Format response to match the expected structure
        return JSONResponse(
            content={
                "success": result["status"] == "success",
                "status": result["status"],
                "converted_project": {
                    "blocks": {
                        "blocks": result["project"]["blocks"],
                        "languageVersion": 0
                    },
                    "variables": result["project"]["variables"],
                },
                "flexBlocks": result["flexBlocks"],
                "pyBlockCode": result["pyBlockCode"],
                "errors": result["errors"]
            })
    except Exception as e:
        raise HTTPException(status_code=500,
                            detail=f"Flex blocks conversion failed: {str(e)}")


@app.delete("/module/{module_name:path}/{version}")
async def delete_module(module_name: str, version: str):
    if not module_name or not version:
        raise HTTPException(status_code=400,
                            detail="Module name and version are required")

    try:
        # Use the full module name (e.g., 'matplotlib.pyplot') not just base module
        delete_query = "DELETE FROM blocks WHERE module = %s AND version = %s RETURNING id"

        with db_conn.get_cursor() as cursor:
            cursor.execute(delete_query, [module_name, version])
            deleted_ids = cursor.fetchall()
            delete_count = len(deleted_ids) if deleted_ids else 0

        return JSONResponse(
            content={
                "success": True,
                "module": module_name,
                "version": version,
                "deleted_count": delete_count
            })
    except Exception as e:
        raise HTTPException(status_code=500,
                            detail=f"Deletion failed: {str(e)}")


@app.put("/module")
async def convert_module(module_input: Dict[str, Any]):
    """
    Convert a Python module to blocks and save to database.

    Request body should contain:
    - module: The module name (e.g., 'sklearn.svm')
    - version: The module version (optional, for tracking purposes)
    - enable_filtering: Enable symbol filtering (optional, default: True)
    - filter_config: Path to custom filter config (optional)

    This endpoint will:
    1. Convert the module to blocks
    2. Delete any existing blocks for the same module and version
    3. Insert the new blocks into the database
    """
    # Validate input
    if "module" not in module_input:
        raise HTTPException(status_code=400,
                            detail="Missing 'module' field in request body")

    module_name = module_input["module"]
    module_version = module_input.get("version", "")
    enable_filtering = module_input.get("enable_filtering", True)
    filter_config = module_input.get("filter_config", None)
    enable_categorization = module_input.get("enable_categorization", True)
    categorization_config = module_input.get("categorization_config", None)

    # Validate module name format
    if not module_name or not isinstance(module_name, str):
        raise HTTPException(status_code=400, detail="Invalid module name")

    try:
        # Create a converter with the specified filtering and categorization options
        # This allows per-request configuration
        converter = ModuleToBlocksConverter(
            db_conn,
            enable_filtering=enable_filtering,
            filter_config=filter_config,
            enable_categorization=enable_categorization,
            categorization_config=categorization_config,
            verbose=False)

        # Convert module to blocks
        print(f"Converting module: {module_name}")
        if enable_filtering:
            config_file = filter_config or "symbol_filter_config.yaml"
            print(f"Symbol filtering: enabled (config: {config_file})")
        else:
            print("Symbol filtering: disabled")

        blocks = converter.convert_module(module_name)

        # If no blocks generated, return success with empty result
        # This can happen when filtering is enabled and no symbols pass the filter
        if not blocks:
            print(
                f"No blocks generated for module: {module_name} (possibly filtered out)"
            )
            return {
                "success": True,
                "module": module_name,
                "version": module_version or "unknown",
                "filtering_enabled": enable_filtering,
                "message":
                "No symbols extracted. This may be due to: (1) Filtering removed all symbols, (2) Module has no extractable symbols, or (3) Module could not be imported properly.",
                "summary": {
                    "total_blocks": 0,
                    "classes": 0,
                    "methods": 0,
                    "functions": 0
                },
                "database_operations": {
                    "deleted": 0,
                    "inserted": 0
                }
            }

        # Update version in all blocks if provided
        if module_version:
            for block in blocks:
                block['version'] = module_version

        # Get summary
        class_count, method_count, function_count = converter.get_summary(
            blocks)

        # Connect to database
        blocks_table = BlocksTable(db_conn)

        # Delete existing blocks for this module and version
        # Use the full module name (e.g., 'matplotlib.pyplot') not just base module
        delete_count = 0

        try:
            # Build condition for deletion
            # Delete blocks where module matches and version matches
            delete_query = "DELETE FROM blocks WHERE module = %s"
            params = [module_name]

            if module_version:
                delete_query += " AND version = %s"
                params.append(module_version)

            delete_query += " RETURNING id"

            # Execute deletion using the cursor context manager
            with db_conn.get_cursor() as cursor:
                cursor.execute(delete_query, params)
                deleted_ids = cursor.fetchall()
                delete_count = len(deleted_ids) if deleted_ids else 0

            print(
                f"Deleted {delete_count} existing blocks for module {module_name} version {module_version}"
            )
        except Exception as e:
            print(f"Warning: Could not delete existing blocks: {e}")

        # Insert new blocks
        total_inserted = 0
        batch_size = 100

        for i in range(0, len(blocks), batch_size):
            batch = blocks[i:i + batch_size]
            try:
                inserted_ids = blocks_table.bulk_insert_blocks(batch)
                total_inserted += len(inserted_ids)
                print(
                    f"Inserted batch {i//batch_size + 1}: {len(inserted_ids)} blocks"
                )
            except Exception as e:
                print(f"Error inserting batch {i//batch_size + 1}: {e}")
                # Continue with other batches even if one fails

        # Prepare response
        response = {
            "success": True,
            "module": module_name,
            "version": module_version or "unknown",
            "filtering_enabled": enable_filtering,
            "summary": {
                "total_blocks": len(blocks),
                "classes": class_count,
                "methods": method_count,
                "functions": function_count
            },
            "database_operations": {
                "deleted": delete_count,
                "inserted": total_inserted
            }
        }

        # Check if all blocks were inserted successfully
        if total_inserted < len(blocks):
            response[
                "warning"] = f"Only {total_inserted} out of {len(blocks)} blocks were inserted"

        return JSONResponse(content=response)

    except ImportError as e:
        raise HTTPException(
            status_code=404,
            detail=
            f"Module '{module_name}' not found or cannot be imported: {str(e)}"
        )
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        raise HTTPException(status_code=500,
                            detail=f"Module conversion failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
