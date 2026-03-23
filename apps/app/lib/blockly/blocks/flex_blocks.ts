/**
 * @fileoverview Flex block definitions and registration utilities
 * This file handles the definition and registration of flex blocks loaded from the database
 */

import * as Blockly from "blockly/core";
import { pythonGenerator } from "blockly/python";

import { Block } from "@/lib/db/schema";
import { getBlockColor } from "@/lib/blockly/category-colors";

// Import the simple flex message update extension
import "@/lib/blockly/extensions/flex_msg_update";

// Track which flex blocks have been registered to prevent duplicates
const registeredFlexBlocks = new Set<string>();

/**
 * Defines a single flex block from database
 */
function defineFlexBlock(blk: Block): void {
  // Set block data FIRST so it's available during init
  if (!Blockly.Blocks[blk.blkType]) {
    Blockly.Blocks[blk.blkType] = {};
  }

  Blockly.Blocks[blk.blkType].data = {
    name: blk.name,
    blk_message: blk.blkMessage,
    blk_inputs: blk.inputs,
    blk_output: blk.output,
    blk_code: blk.blkCode,
    description: blk.description,
    contents: blk.contents,
    py_import: blk.pyImport,
    item_type: blk.itemType,
    output_vars: blk.outputVars,
  };

  // Basic block definition for defineBlocksWithJsonArray (JSON only, no functions)
  const blockDef: any = {
    type: blk.blkType,
    message0: "%1", // Simple placeholder that will be replaced by our custom init
    args0: [
      {
        type: "field_label_serializable",
        name: "MSG",
        text: blk.blkMessage || blk.name || 'Flex Block'
      }
    ],
    colour: getBlockColor(blk),
    tooltip: blk.description,
    helpUrl: "", // TODO: Add helpUrl from database
    inputsInline: true,
    extensions: ['flex_msg_update'], // Add our simple message update extension
  };

  // Set output/statement connections in the JSON definition
  const hasOutput = (blk.output && blk.output.length > 0) ||
                   (blk.outputVars && blk.outputVars.length > 0);

  if (hasOutput) {
    blockDef.output = "null";
  } else {
    blockDef.previousStatement = null;
    blockDef.nextStatement = null;
  }

  // Define the block using JSON
  Blockly.common.defineBlocksWithJsonArray([blockDef]);

  // Add custom init function AFTER block definition
  const originalInit = Blockly.Blocks[blk.blkType].init;

  Blockly.Blocks[blk.blkType].init = function(this: Blockly.Block) {
    // Call the original init first if it exists
    if (originalInit) {
      originalInit.call(this);
    }

    // Get the initial message from block data
    const blockData = Blockly.Blocks[blk.blkType].data;
    const initialMessage = blockData?.blk_message || blockData?.name || 'Flex Block';

    // Update the MSG field with the correct initial message
    const msgField = this.getField('MSG');
    if (msgField) {
      msgField.setValue(initialMessage);
    }
  };
}

/**
 * Generates Python code for a flex block
 */
function generateFlexBlockCode(blk: Block): void {
  // Skip if already has a generator
  if (pythonGenerator.forBlock[blk.blkType]) {
    return;
  }

  pythonGenerator.forBlock[blk.blkType] = (block: any, generator: any) => {
    const curCode = block.data?.blk_code || "";
    if (blk.output) {
      return [curCode + "\n", generator.ORDER_ATOMIC];
    } else {
      return curCode + "\n";
    }
  };
}

/**
 * Registers all flex blocks from database
 * @param blocks Array of flex blocks from database
 */
export function registerFlexBlock(blk: Block): void {
  defineFlexBlock(blk);
  generateFlexBlockCode(blk);
}

/**
 * Updates flex block message fields in workspace - Simple approach
 * This is the main function UI editors should call when blk_message changes
 * @param workspace The Blockly workspace
 * @param blockType The specific flex block type to update
 * @param newMessage The new message to display
 */
export function updateFlexBlockMessage(
  workspace: Blockly.Workspace,
  blockType: string,
  newMessage: string
): void {
  const allBlocks = workspace.getAllBlocks(false);

  allBlocks.forEach((block: Blockly.Block) => {
    if (block.type === blockType && (block as any).updateMessageField) {
      // Update the MSG field display
      (block as any).updateMessageField(newMessage);

      // Also update the data for consistency
      if (block.data) {
        (block.data as any).blk_message = newMessage;
      }
    }
  });
}

/**
 * Updates a specific flex block's message field
 * @param block The block instance to update
 * @param newMessage The new message to display
 */
export function updateSingleFlexBlockMessage(block: Blockly.Block, newMessage: string): void {
  if ((block as any).updateMessageField) {
    (block as any).updateMessageField(newMessage);

    // Update data for consistency
    if (block.data) {
      (block.data as any).blk_message = newMessage;
    }
  }
}
