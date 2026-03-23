/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A mutator for dict literal blocks that can have a variable number of key-value pairs.
 */

import * as Blockly from "blockly/core";

import {
  createAddDictItemField,
  createRemoveDictItemField,
} from "../fields/fields_dict_item";

interface DictItemMutatorBlock extends Blockly.Block {
  dictItemCount_: number;
  updateShape_: () => void;
  addDictItem: () => void;
  removeDictItem: () => void;
  [key: string]: any; // Allow for saved connections
}

/**
 * The mutator for blocks that can have a variable number of dict items.
 */
export const dictItemMutator = {
  /**
   * Creates XML to represent number of key-value pairs.
   * @returns XML storage element.
   * @this {DictItemMutatorBlock}
   */
  mutationToDom: function (this: DictItemMutatorBlock): Element {
    const container = Blockly.utils.xml.createElement("mutation");
    container.setAttribute(
      "dict_item_count",
      String(this.dictItemCount_ || 0)
    );
    return container;
  },

  /**
   * Parses XML to restore the item count.
   * @param xmlElement XML storage element.
   * @this {DictItemMutatorBlock}
   */
  domToMutation: function (
    this: DictItemMutatorBlock,
    xmlElement: Element
  ): void {
    const itemCount = parseInt(
      xmlElement.getAttribute("dict_item_count") || "0"
    );
    this.dictItemCount_ = Math.max(0, itemCount);
    this.updateShape_();
  },

  /**
   * Returns the state of this block as a JSON serializable object.
   * @returns The state of this block, ie the item count.
   * @this {DictItemMutatorBlock}
   */
  saveExtraState: function (this: DictItemMutatorBlock): {
    dictItemCount: number;
  } {
    return {
      dictItemCount: this.dictItemCount_ || 0,
    };
  },

  /**
   * Applies the given state to this block.
   * @param state The state to apply to this block, ie the item count.
   * @this {DictItemMutatorBlock}
   */
  loadExtraState: function (
    this: DictItemMutatorBlock,
    state: { dictItemCount: number }
  ): void {
    this.dictItemCount_ = Math.max(0, state.dictItemCount || 0);
    this.updateShape_();
  },

  /**
   * Updates the block's shape based on item count.
   * @this {DictItemMutatorBlock}
   */
  updateShape_: function (this: DictItemMutatorBlock): void {
    const itemCount = this.dictItemCount_ || 0;

    // Save existing connections
    const keyConnections: any[] = [];
    const valueConnections: any[] = [];
    
    for (let i = 1; i <= 20; i++) {
      // Save key connections
      const keyInput = this.getInput(`KEY_${i}`);
      if (keyInput && keyInput.connection && keyInput.connection.targetConnection) {
        keyConnections[i] = keyInput.connection.targetConnection;
      }
      
      // Save value connections
      const valueInput = this.getInput(`VALUE_${i}`);
      if (valueInput && valueInput.connection && valueInput.connection.targetConnection) {
        valueConnections[i] = valueInput.connection.targetConnection;
      }
    }

    // Remove all existing inputs except DICT and CLOSE_BRACE
    for (let i = 1; i <= 20; i++) {
      if (this.getInput(`KEY_${i}`)) {
        this.removeInput(`KEY_${i}`);
      }
      if (this.getInput(`COLON_${i}`)) {
        this.removeInput(`COLON_${i}`);
      }
      if (this.getInput(`VALUE_${i}`)) {
        this.removeInput(`VALUE_${i}`);
      }
      if (this.getInput(`COMMA_${i}`)) {
        this.removeInput(`COMMA_${i}`);
      }
    }

    // Re-create inputs based on item count
    for (let i = 1; i <= itemCount; i++) {
      // Add key input
      const keyInput = this.appendValueInput(`KEY_${i}`);
      keyInput.setAlign(Blockly.inputs.Align.RIGHT);
      
      // Add colon separator
      this.appendDummyInput(`COLON_${i}`).appendField(":");
      
      // Add value input
      const valueInput = this.appendValueInput(`VALUE_${i}`);
      valueInput.setAlign(Blockly.inputs.Align.RIGHT);
      
      // Add comma separator (except for the last item)
      const isLastItem = i === itemCount;
      const separator = isLastItem ? "" : ", ";
      if (separator) {
        this.appendDummyInput(`COMMA_${i}`).appendField(separator);
      }
      
      // Restore key connection if available
      if (keyConnections[i]) {
        const keyInput = this.getInput(`KEY_${i}`);
        if (keyInput && keyInput.connection) {
          keyConnections[i].connect(keyInput.connection);
        }
      }
      
      // Restore value connection if available
      if (valueConnections[i]) {
        const valueInput = this.getInput(`VALUE_${i}`);
        if (valueInput && valueInput.connection) {
          valueConnections[i].connect(valueInput.connection);
        }
      }
    }

    // Update closing brace
    const closeBraceInput = this.getInput("CLOSE_BRACE");
    if (closeBraceInput) {
      // Clear existing fields
      const fields = closeBraceInput.fieldRow.slice();
      fields.forEach((field: any) => closeBraceInput.removeField(field.name));
      
      // Add closing brace
      closeBraceInput.appendField("}");
    }

    // Update button visibility in DICT input
    const dictInput = this.getInput("DICT");
    if (dictInput) {
      // Update add button visibility (hide if 20 or more items)
      const addField = this.getField("ADD_ITEM");
      if (addField) {
        addField.setVisible(itemCount < 20);
      }

      // Update remove button visibility (always visible if there are items)
      const removeField = this.getField("REMOVE_ITEM");
      if (removeField) {
        removeField.setVisible(itemCount > 0);
      }
    }
  },
};

/**
 * Helper function that initializes the block with the dict item mutator.
 * @this {DictItemMutatorBlock}
 */
export const dictItemMutatorHelper = function (
  this: DictItemMutatorBlock
): void {
  // Initialize item count
  this.dictItemCount_ = 0;

  // Add the add and remove buttons to DICT input
  const dictInput = this.getInput("DICT");
  if (dictInput) {
    // Add add item field
    dictInput.appendField(createAddDictItemField(), "ADD_ITEM");

    // Add remove item field
    dictInput.appendField(createRemoveDictItemField(), "REMOVE_ITEM");
  }

  // Define methods for adding and removing items
  this.addDictItem = function () {
    if (this.dictItemCount_ >= 20) {
      return;
    }

    this.dictItemCount_ = (this.dictItemCount_ || 0) + 1;
    this.updateShape_();
  };

  this.removeDictItem = function () {
    if (this.dictItemCount_ <= 0) {
      return;
    }

    this.dictItemCount_ = Math.max(0, (this.dictItemCount_ || 0) - 1);
    this.updateShape_();
  };

  // Initial update to set button visibility
  this.updateShape_();
};

/**
 * Register the dict item mutator.
 * Call this function to register the mutator extension.
 */
export function registerDictItemMutator(): void {
  Blockly.Extensions.registerMutator(
    "dict_item_mutator",
    dictItemMutator,
    dictItemMutatorHelper
  );
}