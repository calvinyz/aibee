/**
 * @license
 * Copyright 2024 AIBEE
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from "blockly/core";

// WeakMap to track blocks currently being disposed
const disposingBlocks = new WeakMap<Blockly.Block, boolean>();

/**
 * Helper function to create cascade delete functionality for a block
 */
function setupCascadeDelete(
  block: Blockly.Block,
  nameFieldName: string,
  relatedBlockTypes: string[]
) {
  // Store reference to the original dispose method
  const originalDispose = block.dispose.bind(block);

  // Override dispose to add cascade delete
  block.dispose = function (healStack?: boolean) {
    // Get the name of this definition before disposal
    const defName = this.getFieldValue(nameFieldName);

    if (defName && this.workspace && !disposingBlocks.get(this)) {
      // Mark this block as being disposed to prevent recursive calls
      disposingBlocks.set(this, true);

      // Find and delete all related blocks
      const blocks = this.workspace.getAllBlocks(false);

      // Collect blocks to delete (to avoid modifying collection while iterating)
      const blocksToDelete: Blockly.Block[] = [];

      blocks.forEach((block: Blockly.Block) => {
        // Skip if block is already being disposed or is not in workspace
        if (disposingBlocks.get(block) || !block.workspace) {
          return;
        }

        if (relatedBlockTypes.includes(block.type)) {
          const blockName = block.getFieldValue(nameFieldName);
          if (blockName === defName) {
            blocksToDelete.push(block);
          }
        }
      });

      // Delete all related blocks from top-level blocks first
      // Sort blocks so that top-level blocks are deleted before their children
      blocksToDelete.sort((a, b) => {
        // If a is a parent of b, delete b first
        if (a.getDescendants(false).includes(b)) {
          return 1;
        }
        // If b is a parent of a, delete a first
        if (b.getDescendants(false).includes(a)) {
          return -1;
        }
        // Otherwise, prefer to delete top-level blocks first
        const aIsTop = !a.getParent();
        const bIsTop = !b.getParent();
        if (aIsTop && !bIsTop) return -1;
        if (!aIsTop && bIsTop) return 1;
        return 0;
      });

      // Delete all related blocks
      blocksToDelete.forEach((block) => {
        try {
          if (block.workspace) {
            block.dispose(false);
          }
        } catch (e) {
          // Ignore errors if block was already disposed
          console.warn("Error disposing related block:", e);
        }
      });
    }

    // Call the original dispose method
    originalDispose(healStack);
  };
}

/**
 * Register the cascade delete extension for classes
 */
Blockly.Extensions.register(
  "def_cascade_delete_class",
  function (this: Blockly.Block) {
    setupCascadeDelete(this, "CLASS_NAME", ["classes_object"]);
  }
);

/**
 * Register the cascade delete extension for functions
 */
Blockly.Extensions.register(
  "def_cascade_delete_function",
  function (this: Blockly.Block) {
    setupCascadeDelete(this, "NAME", [
      "functions_callnoreturn",
      "functions_callreturn",
    ]);
  }
);
