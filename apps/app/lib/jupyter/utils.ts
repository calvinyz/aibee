// Utility functions for Jupyter operations

/**
 * Merge Python imports from the same module
 * @param imports - Array of import statements to merge
 * @returns Array of merged import statements
 */
export function mergePythonImports(imports: string[]): string[] {
  // Group imports by type and module
  const fromImports = new Map<string, Set<string>>();
  const regularImports = new Set<string>();

  for (const imp of imports) {
    // Match "from module import items" pattern
    const fromMatch = imp.match(/^from\s+([^\s]+)\s+import\s+(.+)$/);

    if (fromMatch) {
      const [, moduleName, importItems] = fromMatch;

      // Parse the import items (handle parentheses and multiple items)
      const cleanItems = importItems
        .replace(/[()]/g, '') // Remove parentheses
        .split(/,\s*/); // Split by comma

      // Get or create the Set for this module
      if (!fromImports.has(moduleName)) {
        fromImports.set(moduleName, new Set<string>());
      }

      const moduleImports = fromImports.get(moduleName)!;

      // Add each item to the Set (preserves uniqueness)
      for (const item of cleanItems) {
        const trimmedItem = item.trim();
        if (trimmedItem) {
          moduleImports.add(trimmedItem);
        }
      }
    } else {
      // Regular "import module" statement - don't merge these
      regularImports.add(imp);
    }
  }

  // Reconstruct the imports
  const mergedImports: string[] = [];

  // Add regular imports
  for (const imp of regularImports) {
    mergedImports.push(imp);
  }

  // Add merged from imports
  for (const [moduleName, items] of fromImports) {
    if (items.size > 0) {
      // Sort the items alphabetically for consistency
      const sortedItems = Array.from(items).sort((a, b) => {
        // Extract the base name (before 'as' if present) for sorting
        const getBaseName = (item: string) => {
          const asMatch = item.match(/^([^\s]+)(\s+as\s+.+)?$/);
          return asMatch ? asMatch[1] : item;
        };
        return getBaseName(a).localeCompare(getBaseName(b));
      });

      // Join with comma and space
      const importStatement = `from ${moduleName} import ${sortedItems.join(', ')}`;
      mergedImports.push(importStatement);
    }
  }

  return mergedImports;
}

/**
 * Sort Python import statements according to PEP 8 conventions
 * @param imports - Array of import statements to sort
 * @returns Sorted array of import statements
 */
export function sortPythonImports(imports: string[]): string[] {
  // Helper function to determine import category
  const getImportCategory = (imp: string): number => {
    // Extract the module name from the import statement
    const fromMatch = imp.match(/^from\s+([^\s]+)/);
    const importMatch = imp.match(/^import\s+([^\s,]+)/);
    const moduleName = fromMatch ? fromMatch[1] : (importMatch ? importMatch[1] : '');
    
    // Python standard library modules (common ones)
    const stdLibModules = [
      'abc', 'argparse', 'ast', 'asyncio', 'base64', 'collections', 'copy',
      'csv', 'datetime', 'decimal', 'enum', 'functools', 'hashlib', 'heapq',
      'http', 'io', 'itertools', 'json', 'logging', 'math', 'os', 'pathlib',
      'pickle', 'platform', 'queue', 're', 'random', 'shutil', 'socket',
      'sqlite3', 'string', 'subprocess', 'sys', 'tempfile', 'threading',
      'time', 'typing', 'unittest', 'urllib', 'uuid', 'warnings', 'weakref'
    ];
    
    // Check if it's a relative import
    if (moduleName.startsWith('.')) {
      return 3; // Local/relative imports
    }
    
    // Check if it's a standard library module
    const baseModule = moduleName.split('.')[0];
    if (stdLibModules.includes(baseModule)) {
      return 1; // Standard library
    }
    
    // Everything else is considered third-party
    return 2; // Third-party imports
  };
  
  // Sort the imports
  return [...imports].sort((a, b) => {
    const categoryA = getImportCategory(a);
    const categoryB = getImportCategory(b);
    
    // First sort by category
    if (categoryA !== categoryB) {
      return categoryA - categoryB;
    }
    
    // Within the same category, sort alphabetically
    // But separate 'from' imports from 'import' imports
    const aIsFrom = a.startsWith('from ');
    const bIsFrom = b.startsWith('from ');
    
    if (aIsFrom !== bIsFrom) {
      // 'import' statements come before 'from' statements
      return aIsFrom ? 1 : -1;
    }
    
    // Finally, sort alphabetically
    return a.localeCompare(b);
  });
}



/**
 * Convert Python code to Jupyter notebook format
 * @param pyImports - Python import statements
 * @param pyCode - Python code to convert
 * @param blockMetadata - Optional block metadata for mapping code to blocks
 * @returns Jupyter notebook object
 */
export function createJupyterNotebook(
  blockMetadata?: Array<{ code: string; blockId: string; contents?: any }>
) {
  const notebook = {
    cells: [] as Array<{
      cell_type: "code" | "markdown";
      source: string[];
      metadata: Record<string, any>;
      execution_count?: number | null;
      outputs?: any[];
    }>,
    metadata: {
      kernelspec: {
        display_name: "Python 3",
        language: "python",
        name: "python3",
      },
      language_info: {
        name: "python",
        version: "3.9.0",
        mimetype: "text/x-python",
        file_extension: ".py",
        pygments_lexer: "ipython3",
        codemirror_mode: {
          name: "ipython",
          version: 3,
        },
      },
    },
    nbformat: 4,
    nbformat_minor: 5,
  };

  // If we have block metadata, use it to create cells
  if (blockMetadata && blockMetadata.length > 0) {
    blockMetadata.forEach((block) => {
      // Create cells if there's code OR contents (not just code)
      if (block.code.trim() || block.contents) {
        const lines = block.code.trim()
          ? block.code.split('\n').map(line => line + '\n')
          : []; // Empty array for content-only blocks

        // Remove trailing empty line if present for code blocks
        if (lines.length > 0 && lines[lines.length - 1] === '\n') {
          lines.pop();
        }

        notebook.cells.push({
          cell_type: "code",
          source: lines.length > 0 ? lines : [""], // Empty string for content-only blocks
          metadata: {
            id: block.blockId,
            ...(block.contents && { contents: block.contents }) // Include contents if available
          },
          execution_count: null,
          outputs: [],
        });
      }
    });
  }

  return notebook;
}
