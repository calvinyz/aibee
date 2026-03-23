"""
Utility functions for code_to_blocks module.
Contains helper functions for block ID generation, JSON parsing, and other utilities.
"""

import json
import random
from typing import Any, Dict, Optional


def generate_block_id() -> str:
    """
    Generate a 20-character string ID for blocks.
    
    Returns:
        A 20-character string randomly selected from allowed characters
    """
    chars = '!#$%()*+,-./:;=?@[]^_`{|}~ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    return ''.join(random.choice(chars) for _ in range(20))


def get_block_prop(block: Dict[str, Any], prop_name: str) -> Any:
    """
    Get a property from a block, parsing JSON if needed.
    
    Args:
        block: Block dictionary
        prop_name: Name of the property to get
        
    Returns:
        The property value, parsed from JSON if it was a string
    """
    prop_val = block.get(prop_name)
    if prop_val and isinstance(prop_val, str):
        try:
            prop_val = json.loads(prop_val)
        except:
            pass
    return prop_val


def create_project_json(blocks: list, variables: list) -> Dict[str, Any]:
    """
    Create a block project JSON structure.
    
    Args:
        blocks: List of block dictionaries
        variables: List of variable dictionaries
        
    Returns:
        Project JSON dictionary
    """
    return {
        "blocks": {
            "languageVersion": 0,
            "blocks": blocks
        },
        "variables": variables
    }


def determine_import_format(block_type: str, display_name: str, 
                           import_map: Dict[str, str]) -> int:
    """
    Determine the currentImportFormat index based on how the function/class was imported.
    Returns the index that matches the current import style.
    
    Args:
        block_type: The block type (e.g., 'sklearn-svm-SVC')
        display_name: The display name used in code (e.g., 'SVC')
        import_map: Dictionary mapping imported names to full paths
        
    Returns:
        Index of the import format (0-based)
    """
    # This logic determines which import format is being used
    # Format 0: Direct import (from x.y.z import ClassName)
    # Format 1: Module import (from x import y; y.ClassName)
    # Format 2: Full import (import x; x.y.z.ClassName)
    
    # Get the full path from block_type
    full_path = block_type.replace('-', '.')
    
    # Check if the display_name matches a direct import
    if display_name in import_map and import_map[display_name] == block_type:
        return 0  # Direct import format
    
    # Check for module imports
    parts = full_path.split('.')
    if len(parts) > 1:
        # Check if we're using a module import format
        for i in range(1, len(parts)):
            module_name = '.'.join(parts[:i])
            if module_name in import_map:
                expected_display = '.'.join(parts[i:])
                if display_name == expected_display:
                    return i  # Module import at this level
    
    # Default to full path import
    return len(parts) - 1 if parts else 0


def extract_operator_mapping() -> Dict[str, str]:
    """
    Get the mapping of Python AST operators to Blockly operators.
    
    Returns:
        Dictionary mapping operator names to their Blockly equivalents
    """
    return {
        # Arithmetic operators
        'Add': 'ADD',
        'Sub': 'MINUS',
        'Mult': 'MULTIPLY',
        'Div': 'DIVIDE',
        'FloorDiv': 'DIVIDE',  # Python // maps to regular divide in Blockly
        'Mod': 'MODULO',
        'Pow': 'POWER',
        
        # Comparison operators for math_comparison
        'Eq': 'EQ',
        'NotEq': 'NE',
        'Lt': 'LT',
        'LtE': 'LE',
        'Gt': 'GT',
        'GtE': 'GE',
        
        # Logical operators
        'And': 'AND',
        'Or': 'OR',
        'Not': 'NOT',
        
        # Augmented assignment operators
        'AddAssign': 'ADD_ASSIGN',
        'SubAssign': 'SUB_ASSIGN',
        'MultAssign': 'MUL_ASSIGN',
        'DivAssign': 'DIV_ASSIGN',
        'FloorDivAssign': 'FLOOR_DIV_ASSIGN',
        'ModAssign': 'MOD_ASSIGN',
        'PowAssign': 'POW_ASSIGN',
        'BitAndAssign': 'AND_ASSIGN',
        'BitOrAssign': 'OR_ASSIGN',
        'BitXorAssign': 'XOR_ASSIGN',
        'LShiftAssign': 'LSHIFT_ASSIGN',
        'RShiftAssign': 'RSHIFT_ASSIGN',
    }


def get_python_builtins() -> set:
    """
    Get the set of Python built-in functions that should be converted to python-* blocks.
    
    Returns:
        Set of Python built-in function names
    """
    return {
        'abs', 'all', 'any', 'ascii', 'bin', 'bool', 'bytearray', 'bytes',
        'callable', 'chr', 'classmethod', 'compile', 'complex', 'delattr',
        'dict', 'dir', 'divmod', 'enumerate', 'eval', 'exec', 'filter',
        'float', 'format', 'frozenset', 'getattr', 'globals', 'hasattr',
        'hash', 'help', 'hex', 'id', 'input', 'int', 'isinstance',
        'issubclass', 'iter', 'len', 'list', 'locals', 'map', 'max',
        'memoryview', 'min', 'next', 'object', 'oct', 'open', 'ord', 'pow',
        'print', 'property', 'range', 'repr', 'reversed', 'round', 'set',
        'setattr', 'slice', 'sorted', 'staticmethod', 'str', 'sum', 'super',
        'tuple', 'type', 'vars', 'zip'
    }


def format_statement_for_error(statement: str, max_length: int = 50) -> str:
    """
    Format a statement string for error reporting.
    
    Args:
        statement: The statement string to format
        max_length: Maximum length before truncation
        
    Returns:
        Formatted statement string
    """
    if len(statement) > max_length:
        return statement[:max_length] + "..."
    return statement


def is_valid_identifier(name: str) -> bool:
    """
    Check if a string is a valid Python identifier.
    
    Args:
        name: String to check
        
    Returns:
        True if the string is a valid Python identifier
    """
    import keyword
    return name.isidentifier() and not keyword.iskeyword(name)


def escape_string_for_block(s: str) -> str:
    """
    Escape a string for use in a Blockly text block.
    
    Args:
        s: String to escape
        
    Returns:
        Escaped string
    """
    # Escape backslashes first, then quotes
    s = s.replace('\\', '\\\\')
    s = s.replace('"', '\\"')
    s = s.replace('\n', '\\n')
    s = s.replace('\r', '\\r')
    s = s.replace('\t', '\\t')
    return s


def parse_range_call(args: list) -> Optional[Dict[str, Any]]:
    """
    Parse arguments from a range() call to extract start, stop, and step values.
    
    Args:
        args: List of argument nodes from the range() call
        
    Returns:
        Dictionary with 'start', 'stop', and 'step' keys, or None if invalid
    """
    if not args:
        return None
    
    # range(stop)
    if len(args) == 1:
        return {'start': 0, 'stop': args[0], 'step': 1}
    
    # range(start, stop)
    elif len(args) == 2:
        return {'start': args[0], 'stop': args[1], 'step': 1}
    
    # range(start, stop, step)
    elif len(args) == 3:
        return {'start': args[0], 'stop': args[1], 'step': args[2]}
    
    return None


def get_default_block_position(index: int, spacing: int = 30, 
                              start_y: int = 100) -> Dict[str, int]:
    """
    Calculate default position for a block based on its index.
    
    Args:
        index: Index of the block in the sequence
        spacing: Vertical spacing between blocks
        start_y: Starting Y position
        
    Returns:
        Dictionary with 'x' and 'y' coordinates
    """
    return {
        'x': 100,
        'y': start_y + (index * spacing)
    }