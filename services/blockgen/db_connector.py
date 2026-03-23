#!/usr/bin/env python3
"""
PostgreSQL database connector module for block generation.
Provides functions to connect to local PostgreSQL and perform CRUD operations.
"""

import os
import json
from datetime import datetime
from typing import Dict, List, Any, Optional, Union
from contextlib import contextmanager
import psycopg2
from psycopg2.extras import RealDictCursor, Json
from psycopg2 import sql

from db_config import DB_CONFIG


class DatabaseConnection:
    """PostgreSQL database connection manager."""

    def __init__(self,
                 host: Optional[str] = 'localhost',
                 port: Optional[int] = 5432,
                 database: Optional[str] = 'aibee_db',
                 user: Optional[str] = 'aibee_user',
                 password: Optional[str] = 'aibee_password'):
        """
        Initialize database connection parameters.
        Uses provided parameters or falls back to DB_CONFIG from environment.

        Args:
            host: Database host (optional)
            port: Database port (optional)
            database: Database name (optional)
            user: Database user (optional)
            password: Database password (optional)
        """
        self.connection_params = {
            "host": host or DB_CONFIG["host"],
            "port": port or DB_CONFIG["port"],
            "database": database or DB_CONFIG["database"],
            "user": user or DB_CONFIG["user"],
            "password": password or DB_CONFIG["password"]
        }

    @contextmanager
    def get_connection(self):
        """Context manager for database connections."""
        conn = None
        try:
            conn = psycopg2.connect(**self.connection_params)
            yield conn
            conn.commit()
        except Exception as e:
            if conn:
                conn.rollback()
            raise e
        finally:
            if conn:
                conn.close()

    @contextmanager
    def get_cursor(self, dict_cursor: bool = True):
        """Context manager for database cursors."""
        with self.get_connection() as conn:
            cursor_factory = RealDictCursor if dict_cursor else None
            cursor = conn.cursor(cursor_factory=cursor_factory)
            try:
                yield cursor
            finally:
                cursor.close()


class CategoriesTable:
    """Operations for the category table."""

    def __init__(self, db: DatabaseConnection):
        self.db = db

    def get_categories_by_kind(
            self,
            kind: Optional[str] = None,
            exclude_kind: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Get categories filtered by kind, with option to exclude a specific kind.

        Args:
            kind: Filter by specific kind (optional)
            exclude_kind: Exclude categories with this kind (optional)

        Returns:
            List of categories with display names and kinds
        """
        conditions = []
        params = {}

        if kind:
            conditions.append("kind = %(kind)s")
            params["kind"] = kind

        if exclude_kind:
            conditions.append("kind != %(exclude_kind)s")
            params["exclude_kind"] = exclude_kind

        where_clause = " AND ".join(conditions) if conditions else "TRUE"
        query = f"SELECT id, name, display_name, description, kind, colour, custom, is_visible, display_order FROM categories WHERE {where_clause} ORDER BY display_order"

        try:
            with self.db.get_cursor() as cursor:
                cursor.execute(query, params)
                return cursor.fetchall()
        except Exception as e:
            print("Error getting categories by kind: ", e)
            return []

    def get_category_by_name(self, name: str) -> Optional[Dict[str, Any]]:
        """Get a category by name."""
        query = "SELECT * FROM categories WHERE name = %s"

        try:
            with self.db.get_cursor() as cursor:
                cursor.execute(query, (name, ))
                return cursor.fetchone()
        except Exception as e:
            print("Error getting category by name: ", e)
            return None

    def get_category_by_display_name(
            self, display_name: str) -> Optional[Dict[str, Any]]:
        """Get a category by display name."""
        query = "SELECT * FROM categories WHERE display_name = %s"

        try:
            with self.db.get_cursor() as cursor:
                cursor.execute(query, (display_name, ))
                return cursor.fetchone()
        except Exception as e:
            print("Error getting category by display name: ", e)
            return None


class BlocksTable:
    """Operations for the block table."""

    def __init__(self, db: DatabaseConnection):
        self.db = db

    def insert_block(self, block_data: Dict[str, Any]) -> str:
        """
        Insert a new block into the block table.

        Args:
            block_data: Dictionary containing block information
                Required: name, blkType
                Optional: description, itemType, pyImport, params, optionalParams, 
                         class, blkCategory, tags, isVisible, module, version, 
                         premiumLevel, output, inputs, fields, displayOrder, importAlias

        Returns:
            The UUID of the inserted block
        """
        # Handle optionalParams - it could be a dict, string, or None
        optionalParams = block_data.get("optionalParams")
        if optionalParams:
            if isinstance(optionalParams, str):
                # If it's already a JSON string, parse it first
                try:
                    optionalParams = json.loads(optionalParams)
                except json.JSONDecodeError:
                    print(
                        f"Warning: Could not parse optionalParams as JSON: {optionalParams}"
                    )
                    optionalParams = None

            # Now wrap in Json for psycopg2
            if optionalParams is not None:
                optionalParams = Json(optionalParams)
        else:
            optionalParams = None

        # Handle JSON fields
        inputs = block_data.get("inputs", [])
        fields = block_data.get("fields", [])
        importAlias = block_data.get("importAlias", [])

        if inputs:
            inputs = Json(inputs)
        if fields:
            fields = Json(fields)
        if importAlias:
            importAlias = Json(importAlias)

        # Prepare data with defaults - support both camelCase and snake_case
        blk_type = block_data.get("blk_type") or block_data.get("blkType")
        item_type = block_data.get("item_type") or block_data.get("itemType")
        py_import = block_data.get("py_import") or block_data.get("pyImport")
        blk_categories = block_data.get("blk_categories") or block_data.get(
            "blkCategories")
        premium_level = block_data.get("premium_level")
        if premium_level is None:
            premium_level = block_data.get("premiumLevel", 0)
        display_order = block_data.get("display_order")
        if display_order is None:
            display_order = block_data.get("displayOrder", 0)
        blk_message = block_data.get("blk_message") or block_data.get(
            "blkMessage")
        blk_code = block_data.get("blk_code") or block_data.get("blkCode")
        contents = block_data.get("contents")
        output_vars = block_data.get("output_vars") or block_data.get(
            "outputVars")
        import_alias = block_data.get("import_alias") or block_data.get(
            "importAlias")

        # Wrap JSON fields with Json() for psycopg2
        if contents:
            contents = Json(contents)
        if output_vars:
            output_vars = Json(output_vars)

        data = {
            "name": block_data["name"],
            "description": block_data.get("description"),
            "blk_type": blk_type,
            "item_type": item_type,
            "py_import": py_import,
            "params": block_data.get("params", []),
            "optional_params": optionalParams,
            "blk_categories": blk_categories,
            "tags": block_data.get("tags", []),
            "module": block_data.get("module"),
            "version": block_data.get("version"),
            "premium_level": premium_level,
            "output": block_data.get("output"),
            "inputs": inputs if inputs else None,
            "fields": fields if fields else None,
            "display_order": display_order,
            "import_alias": import_alias if import_alias else None,
            "blk_message": blk_message if blk_message else None,
            "blk_code": blk_code if blk_code else None,
            "contents": contents if contents else None,
            "output_vars": output_vars if output_vars else None
        }

        # Note: created_at and updated_at are handled by database defaults (defaultNow())
        query = """
            INSERT INTO blocks (
                name, description, blk_type, item_type, py_import, params, optional_params,
                blk_categories, tags, module, version, premium_level,
                output, inputs, fields, display_order, import_alias, blk_message, blk_code, contents, output_vars
            ) VALUES (
                %(name)s, %(description)s, %(blk_type)s, %(item_type)s, %(py_import)s, %(params)s, %(optional_params)s,
                %(blk_categories)s, %(tags)s, %(module)s, %(version)s, %(premium_level)s,
                %(output)s, %(inputs)s, %(fields)s, %(display_order)s, %(import_alias)s, %(blk_message)s, %(blk_code)s, %(contents)s, %(output_vars)s
            ) RETURNING id
        """

        try:
            with self.db.get_cursor() as cursor:
                cursor.execute(query, data)
                return cursor.fetchone()["id"]
        except Exception as e:
            raise Exception(f"Failed to insert block '{block_data.get('name')}': {str(e)}")

    def upsert_block(self, block_data: Dict[str, Any]) -> str:
        """
        Upsert a block into the block table.

        Args:
            block_data: Dictionary containing block information
        """
        # Check if the block already exists by blk_type
        existing_block = self.search_blocks(blkType=block_data["blk_type"])
        if len(existing_block) > 0:
            return self.update_block(existing_block[0]["id"], block_data)
        else:
            return self.insert_block(block_data)

    def get_block_by_id(self, block_id: str) -> Optional[Dict[str, Any]]:
        """Get a block by its UUID."""
        query = "SELECT * FROM blocks WHERE id = %s"

        try:
            with self.db.get_cursor() as cursor:
                cursor.execute(query, (block_id, ))
                return cursor.fetchone()
        except Exception as e:
            print("Error getting block by id: ", e)
            return None

    def get_blocks_by_name(self, name: str) -> List[Dict[str, Any]]:
        """Get blocks by name (exact match)."""
        query = "SELECT * FROM blocks WHERE name = %s"

        try:
            with self.db.get_cursor() as cursor:
                cursor.execute(query, (name, ))
                return cursor.fetchall()
        except Exception as e:
            print("Error getting blocks by name: ", e)
            return []

    def search_blocks(
            self,
            name_pattern: Optional[str] = None,
            blkType: Optional[str] = None,
            module: Optional[str] = None,
            category: Optional[str] = None,
            tags: Optional[List[str]] = None) -> List[Dict[str, Any]]:
        """
        Search blocks with various filters.

        Args:
            name_pattern: Pattern for name search (uses LIKE)
            blkType: Exact block type
            module: Exact module name
            category: Exact category
            tags: List of tags (matches if block has any of these tags)

        Returns:
            List of matching blocks
        """
        conditions = []
        params = {}

        if name_pattern:
            conditions.append("name LIKE %(name_pattern)s")
            params["name_pattern"] = f"%{name_pattern}%"

        if blkType:
            conditions.append("blk_type = %(blkType)s")
            params["blkType"] = blkType

        if module:
            conditions.append("module = %(module)s")
            params["module"] = module

        if category:
            conditions.append("blk_categories = %(category)s")
            params["category"] = category

        if tags:
            conditions.append("tags && %(tags)s")  # Array overlap operator
            params["tags"] = tags

        where_clause = " AND ".join(conditions) if conditions else "TRUE"
        query = f"SELECT * FROM blocks WHERE {where_clause} ORDER BY name"

        try:
            with self.db.get_cursor() as cursor:
                cursor.execute(query, params)
                return cursor.fetchall()
        except Exception as e:
            print("Error searching blocks: ", e)
            return []

    def update_block(self, block_id: str, updates: Dict[str, Any]) -> bool:
        """
        Update a block by ID.

        Args:
            block_id: UUID of the block to update
            updates: Dictionary of fields to update

        Returns:
            True if a block was updated, False otherwise
        """
        # Remove id from updates if present
        updates = {k: v for k, v in updates.items() if k != "id"}

        if not updates:
            return False

        # Handle JSON fields
        if "optional_params" in updates and updates[
                "optional_params"] is not None:
            updates["optional_params"] = Json(updates["optional_params"])

        if "inputs" in updates and updates["inputs"] is not None:
            updates["inputs"] = Json(updates["inputs"])

        if "fields" in updates and updates["fields"] is not None:
            updates["fields"] = Json(updates["fields"])

        if "import_alias" in updates and updates["import_alias"] is not None:
            updates["import_alias"] = Json(updates["import_alias"])

        if "blk_message" in updates and updates["blk_message"] is not None:
            updates["blk_message"] = updates["blk_message"]

        if "blk_code" in updates and updates["blk_code"] is not None:
            updates["blk_code"] = updates["blk_code"]

        if "contents" in updates and updates["contents"] is not None:
            updates["contents"] = Json(updates["contents"])

        if "output_vars" in updates and updates["output_vars"] is not None:
            updates["output_vars"] = updates["output_vars"]

        # Build update query
        set_clauses = []
        for field in updates:
            set_clauses.append(f"{field} = %({field})s")

        set_clause = ", ".join(set_clauses)
        query = f"UPDATE blocks SET {set_clause} WHERE id = %(id)s"

        updates["id"] = block_id

        try:
            with self.db.get_cursor() as cursor:
                cursor.execute(query, updates)
                return cursor.rowcount > 0
        except Exception as e:
            raise Exception(f"Failed to update block '{block_id}': {str(e)}")

    def delete_block(self, block_id: str) -> bool:
        """
        Delete a block by ID.

        Returns:
            True if a block was deleted, False otherwise
        """
        query = "DELETE FROM blocks WHERE id = %s"

        try:
            with self.db.get_cursor() as cursor:
                cursor.execute(query, (block_id, ))
                return cursor.rowcount > 0
        except Exception as e:
            print("Error deleting block: ", e)
            return False

    def bulk_insert_blocks(self, blocks: List[Dict[str, Any]]) -> List[str]:
        """
        Insert multiple blocks in a single transaction.

        Args:
            blocks: List of block dictionaries

        Returns:
            List of inserted block IDs
        """
        if not blocks:
            return []

        # Prepare all blocks data
        prepared_blocks = []
        for block in blocks:
            # Support both camelCase and snake_case keys from different generators
            # Optional params: may be dict/list/str/None
            raw_optional = block.get("optional_params")
            if raw_optional is None:
                raw_optional = block.get("optionalParams")
            if raw_optional:
                if isinstance(raw_optional, str):
                    try:
                        raw_optional = json.loads(raw_optional)
                    except json.JSONDecodeError:
                        print(
                            f"Warning: Could not parse optionalParams as JSON: {raw_optional}"
                        )
                        raw_optional = None
            optional_params = Json(
                raw_optional) if raw_optional is not None else None

            # JSON fields
            inputs_val = block.get("inputs") or []
            fields_val = block.get("fields") or []
            import_alias_val = block.get("import_alias")
            if import_alias_val is None:
                import_alias_val = block.get("importAlias") or []

            inputs = Json(inputs_val) if inputs_val else None
            fields = Json(fields_val) if fields_val else None
            import_alias = Json(import_alias_val) if import_alias_val else None

            # Arrays and scalars with key fallbacks - support both naming conventions
            blk_type = block.get("blk_type") or block.get("blkType")
            item_type = block.get("item_type") or block.get("itemType")
            py_import = block.get("py_import") or block.get("pyImport")
            blk_categories = block.get("blk_categories") or block.get(
                "blkCategories")
            display_order = block.get("display_order")
            if display_order is None:
                display_order = block.get("displayOrder", 0)
            premium_level = block.get("premium_level")
            if premium_level is None:
                premium_level = block.get("premiumLevel", 0)
            blk_message = block.get("blk_message") or block.get("blkMessage")
            blk_code = block.get("blk_code") or block.get("blkCode")
            contents = block.get("contents")
            output_vars = block.get("output_vars") or block.get("outputVars")
            import_alias_val_bulk = block.get("import_alias") or block.get(
                "importAlias")

            # Wrap JSON fields with Json() for psycopg2
            if contents:
                contents = Json(contents)
            if output_vars:
                output_vars = Json(output_vars)
            if import_alias_val_bulk:
                import_alias_val_bulk = Json(import_alias_val_bulk)

            data = {
                "name": block.get("name"),
                "description": block.get("description"),
                "blk_type": blk_type,
                "item_type": item_type,
                "py_import": py_import,
                "params": block.get("params", []),
                "optional_params": optional_params,
                "blk_categories": blk_categories,
                "tags": block.get("tags", []),
                "module": block.get("module"),
                "version": block.get("version"),
                "premium_level": premium_level,
                "output": block.get("output"),
                "inputs": inputs,
                "fields": fields,
                "display_order": display_order,
                "import_alias": import_alias_val_bulk,
                "blk_message": blk_message,
                "blk_code": blk_code,
                "contents": contents,
                "output_vars": output_vars,
            }
            prepared_blocks.append(data)

        # Note: created_at and updated_at are handled by database defaults (defaultNow())
        query = """
            INSERT INTO blocks (
                name, description, blk_type, item_type, py_import, params, optional_params,
                blk_categories, tags, module, version, premium_level,
                output, inputs, fields, display_order, import_alias, 
                blk_message, blk_code, contents, output_vars
            ) VALUES (
                %(name)s, %(description)s, %(blk_type)s, %(item_type)s, %(py_import)s, %(params)s, %(optional_params)s,
                %(blk_categories)s, %(tags)s, %(module)s, %(version)s, %(premium_level)s,
                %(output)s, %(inputs)s, %(fields)s, %(display_order)s, %(import_alias)s,
                %(blk_message)s, %(blk_code)s, %(contents)s, %(output_vars)s
            ) RETURNING id
        """

        inserted_ids = []
        with self.db.get_cursor() as cursor:
            for i, block_data in enumerate(prepared_blocks):
                try:
                    cursor.execute(query, block_data)
                    inserted_ids.append(cursor.fetchone()["id"])
                except Exception as e:
                    # Log the problematic block data for debugging
                    print(f"\nError inserting block {i}: {e}")
                    print(f"Block name: {block_data.get('name', 'unknown')}")
                    print(f"blk_type: {block_data.get('blk_type')}")
                    print(
                        f"blk_categories: {block_data.get('blk_categories')}")
                    print(
                        f"optional_params type: {type(block_data.get('optional_params'))}"
                    )
                    print(
                        f"import_alias present: {block_data.get('import_alias') is not None}"
                    )
                    try:
                        print(
                            f"Full block data: {json.dumps(block_data, default=str, indent=2)}"
                        )
                    except Exception:
                        pass
                    raise

        return inserted_ids


# Example usage
if __name__ == "__main__":
    # Initialize database connection
    db = DatabaseConnection()

    # Initialize table managers
    blocks_table = BlocksTable(db)
    categories_table = CategoriesTable(db)

    # Example: Insert a block
    block_data = {
        "name":
        "sklearn_svm_SVC",
        "description":
        "Support Vector Classification",
        "blkType":
        "sklearn-svm-SVC",
        "item_type":
        "class",
        "py_import":
        "from sklearn.svm import SVC",
        "params": ["C", "kernel", "degree"],
        "optionalParams": {
            "C": {
                "type": "field_number",
                "name": "C",
                "value": 1.0
            },
            "kernel": {
                "type": "field_input",
                "name": "kernel",
                "text": "rbf"
            },
            "degree": {
                "type": "field_number",
                "name": "degree",
                "value": 3
            }
        },
        "blk_categories": ["machine_learning"],
        "tags": ["classification", "svm", "sklearn"],
        "module":
        "sklearn",
        "version":
        "1.0.0",
        "premiumLevel":
        0,
        "output":
        "sklearn.svm.SVC",
        "inputs": [],
        "fields": [],
        "importAlias": [{
            "name": "SVC",
            "py_import": "from sklearn.svm import SVC"
        }, {
            "name": "svm.SVC",
            "py_import": "from sklearn import svm"
        }]
    }

    try:
        # Insert block
        block_id = blocks_table.insert_block(block_data)
        print(f"Inserted block with ID: {block_id}")

        # Search blocks
        results = blocks_table.search_blocks(name_pattern="SVC",
                                             module="sklearn.svm")
        print(f"Found {len(results)} blocks matching search criteria")

        # Get specific block
        block = blocks_table.get_block_by_id(block_id)
        if block:
            print(f"Retrieved block: {block['name']}")

    except Exception as e:
        print(f"Error: {e}")
