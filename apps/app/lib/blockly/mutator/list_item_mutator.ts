/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A mutator for list item blocks that can have a variable number of indices.
 */

import * as Blockly from "blockly/core";

import {
  createAddListItemIndexField,
  createRemoveListItemIndexField,
} from "../fields/fields_list_item";

interface ListItemMutatorBlock extends Blockly.Block {
  listItemIndexCount_: number;
  updateShape_: () => void;
  addListItemIndex: () => void;
  removeListItemIndex: () => void;
  [key: string]: any; // Allow for saved connections
}

/**
 * The mutator for blocks that can have a variable number of list item indices.
 */
export const listItemMutator = {
  /**
   * Creates XML to represent number of indices.
   * @returns XML storage element.
   * @this {ListItemMutatorBlock}
   */
  mutationToDom: function (this: ListItemMutatorBlock): Element {
    const container = Blockly.utils.xml.createElement("mutation");
    container.setAttribute(
      "list_item_index_count",
      String(this.listItemIndexCount_ || 1)
    );
    return container;
  },

  /**
   * Parses XML to restore the index count.
   * @param xmlElement XML storage element.
   * @this {ListItemMutatorBlock}
   */
  domToMutation: function (
    this: ListItemMutatorBlock,
    xmlElement: Element
  ): void {
    const indexCount = parseInt(
      xmlElement.getAttribute("list_item_index_count") || "1"
    );
    this.listItemIndexCount_ = Math.max(1, indexCount);
    this.updateShape_();
  },

  /**
   * Returns the state of this block as a JSON serializable object.
   * @returns The state of this block, ie the index count.
   * @this {ListItemMutatorBlock}
   */
  saveExtraState: function (this: ListItemMutatorBlock): {
    listItemIndexCount: number;
  } {
    return {
      listItemIndexCount: this.listItemIndexCount_ || 1,
    };
  },

  /**
   * Applies the given state to this block.
   * @param state The state to apply to this block, ie the index count.
   * @this {ListItemMutatorBlock}
   */
  loadExtraState: function (
    this: ListItemMutatorBlock,
    state: { listItemIndexCount: number }
  ): void {
    this.listItemIndexCount_ = Math.max(1, state.listItemIndexCount || 1);
    this.updateShape_();
  },

  /**
   * Updates the block's shape based on index count.
   * @this {ListItemMutatorBlock}
   */
  updateShape_: function (this: ListItemMutatorBlock): void {
    const indexCount = this.listItemIndexCount_ || 1;

    // Save existing connections
    const connections: any[] = [];
    for (let i = 1; i <= 9; i++) {
      const input = this.getInput(`INDEX_${i}`);
      if (input && input.connection && input.connection.targetConnection) {
        connections[i] = input.connection.targetConnection;
      }
    }

    // Save LIST connection
    let listConnection = null;
    const listInput = this.getInput("LIST");
    if (
      listInput &&
      listInput.connection &&
      listInput.connection.targetConnection
    ) {
      listConnection = listInput.connection.targetConnection;
    }

    // Save VALUE connection for lists_item_set
    let valueConnection = null;
    if (this.type === "lists_item_set" || this.type === "lists_accessor_set") {
      const valueInput = this.getInput("VALUE");
      if (
        valueInput &&
        valueInput.connection &&
        valueInput.connection.targetConnection
      ) {
        valueConnection = valueInput.connection.targetConnection;
      }
    }

    // Remove all existing inputs
    for (let i = 1; i <= 9; i++) {
      if (this.getInput(`INDEX_${i}`)) {
        this.removeInput(`INDEX_${i}`);
      }
      if (this.getInput(`CLOSE_BRACKET_${i}`)) {
        this.removeInput(`CLOSE_BRACKET_${i}`);
      }
    }
    if (this.getInput("VALUE")) {
      this.removeInput("VALUE");
    }

    for (let i = 1; i <= indexCount; i++) {
      const input = this.appendValueInput(`INDEX_${i}`);
      input.setAlign(Blockly.inputs.Align.RIGHT);

      const isLastElement = i === indexCount;
      const closingField = isLastElement ? "]" : ", ";
      this.appendDummyInput(`CLOSE_BRACKET_${i}`).appendField(closingField);

      // Restore connection if available
      if (connections[i]) {
        const input = this.getInput(`INDEX_${i}`);
        if (input && input.connection) {
          connections[i].connect(input.connection);
        }
      }
    }

    // For lists_item_set, add VALUE input at the end
    if (this.type === "lists_item_set" || this.type === "lists_accessor_set") {
      const valueInput = this.appendValueInput("VALUE");
      valueInput.appendField(" to ");

      // Restore VALUE connection
      if (valueConnection) {
        const valueInput = this.getInput("VALUE");
        if (valueInput && valueInput.connection) {
          valueConnection.connect(valueInput.connection);
        }
      }
    }

    // Restore LIST connection
    if (listConnection) {
      const listInputRestored = this.getInput("LIST");
      if (listInputRestored && listInputRestored.connection) {
        listConnection.connect(listInputRestored.connection);
      }
    }

    // Update button visibility in LIST input
    const listInputButtons = this.getInput("LIST");
    if (listInputButtons) {
      // Update add button visibility (hide if 9 or more indices)
      const addField = this.getField("ADD_INDEX");
      if (addField) {
        addField.setVisible(indexCount < 9);
      }

      // Update remove button visibility (hide if only 1 index)
      const removeField = this.getField("REMOVE_INDEX");
      if (removeField) {
        removeField.setVisible(indexCount > 1);
      }
    }
  },
};

/**
 * Helper function that initializes the block with the list item mutator.
 * @this {ListItemMutatorBlock}
 */
export const listItemMutatorHelper = function (
  this: ListItemMutatorBlock
): void {
  // Initialize index count
  this.listItemIndexCount_ = 1;

  // Add the add and remove buttons to LIST input
  const listInput = this.getInput("LIST");
  if (listInput) {
    // Add add index field
    listInput.appendField(createAddListItemIndexField(), "ADD_INDEX");

    // Add remove index field
    listInput.appendField(createRemoveListItemIndexField(), "REMOVE_INDEX");
  }

  // Define methods for adding and removing indices
  this.addListItemIndex = function () {
    if (this.listItemIndexCount_ >= 9) {
      return;
    }

    this.listItemIndexCount_ = (this.listItemIndexCount_ || 1) + 1;
    this.updateShape_();
  };

  this.removeListItemIndex = function () {
    if (this.listItemIndexCount_ <= 1) {
      return;
    }

    this.listItemIndexCount_ = Math.max(1, (this.listItemIndexCount_ || 1) - 1);
    this.updateShape_();
  };

  // Initial update to set button visibility
  this.updateShape_();
};

/**
 * Register the list item mutator.
 * Call this function to register the mutator extension.
 */
export function registerListItemMutator(): void {
  Blockly.Extensions.registerMutator(
    "list_item_mutator",
    listItemMutator,
    listItemMutatorHelper
  );
}
