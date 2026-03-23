/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A mutator for tuple blocks that can have a variable number of elements.
 */

import * as Blockly from "blockly/core";

import {
  createHideLastParamField,
  createShowNextParamField,
} from "../fields/fields_param";

interface TuplesElementMutatorBlock extends Blockly.Block {
  elementCount_: number;
  updateShape_: () => void;
  addElement: () => void;
  removeElement: () => void;
  showNextParam: () => void;
  hideLastParam: () => void;
  [key: string]: any; // Allow for saved connections
}

/**
 * The mutator for blocks that can have a variable number of tuple elements.
 */
export const tuplesElementMutator = {
  /**
   * Creates XML to represent number of elements.
   * @returns XML storage element.
   * @this {TuplesElementMutatorBlock}
   */
  mutationToDom: function (this: TuplesElementMutatorBlock): Element {
    const container = Blockly.utils.xml.createElement("mutation");
    container.setAttribute("element_count", String(this.elementCount_ || 2));
    return container;
  },

  /**
   * Parses XML to restore the element count.
   * @param xmlElement XML storage element.
   * @this {TuplesElementMutatorBlock}
   */
  domToMutation: function (
    this: TuplesElementMutatorBlock,
    xmlElement: Element
  ): void {
    const elementCount = parseInt(
      xmlElement.getAttribute("element_count") || "2"
    );
    this.elementCount_ = Math.max(2, elementCount);
    this.updateShape_();
  },

  /**
   * Returns the state of this block as a JSON serializable object.
   * @returns The state of this block, ie the element count.
   * @this {TuplesElementMutatorBlock}
   */
  saveExtraState: function (this: TuplesElementMutatorBlock): {
    elementCount: number;
  } {
    return {
      elementCount: this.elementCount_ || 2,
    };
  },

  /**
   * Applies the given state to this block.
   * @param state The state to apply to this block, ie the element count.
   * @this {TuplesElementMutatorBlock}
   */
  loadExtraState: function (
    this: TuplesElementMutatorBlock,
    state: { elementCount: number }
  ): void {
    this.elementCount_ = Math.max(2, state.elementCount || 2);
    this.updateShape_();
  },

  /**
   * Updates the block's shape based on element count.
   * @this {TuplesElementMutatorBlock}
   */
  updateShape_: function (this: TuplesElementMutatorBlock): void {
    const elementCount = this.elementCount_ || 2;

    // Save existing connections
    const connections: any[] = [];
    for (let i = 1; i <= 9; i++) {
      const input = this.getInput(`ELEMENT_${i}`);
      if (input && input.connection && input.connection.targetConnection) {
        connections[i] = input.connection.targetConnection;
      }
    }

    // Save VALUE connection for tuples_set
    let valueConnection = null;
    if (this.type === "tuples_set") {
      const valueInput = this.getInput("VALUE");
      if (
        valueInput &&
        valueInput.connection &&
        valueInput.connection.targetConnection
      ) {
        valueConnection = valueInput.connection.targetConnection;
      }
    }

    if (this.getInput("ELEMENTS_ROW")) {
      this.removeInput("ELEMENTS_ROW");
    }

    // Remove all element inputs (except ELEMENTS dummy input)
    for (let i = 1; i <= 9; i++) {
      if (this.getInput(`ELEMENT_${i}`)) {
        this.removeInput(`ELEMENT_${i}`);
      }
    }
    if (this.getInput("END_ROW_VALUE")) {
      this.removeInput("END_ROW_VALUE");
    }
    if (this.getInput("VALUE")) {
      this.removeInput("VALUE");
    }

    // Add element inputs based on element count

    this.appendDummyInput("ELEMENTS_ROW");

    for (let i = 1; i <= elementCount; i++) {
      const elementInput = this.appendValueInput(`ELEMENT_${i}`).setAlign(
        Blockly.inputs.Align.RIGHT
      );

      // Add comma before each element except the first one
      if (i > 1) {
        // Insert comma at the beginning of the input
        elementInput.insertFieldAt(
          0,
          new Blockly.FieldLabel(","),
          `COMMA_${i}`
        );
      }

      // Restore connection if available
      if (connections[i]) {
        const input = this.getInput(`ELEMENT_${i}`);
        if (input && input.connection) {
          connections[i].connect(input.connection);
        }
      }
    }

    // For tuples_set, add VALUE input at the end
    if (this.type === "tuples_set") {
      this.appendEndRowInput("END_ROW_VALUE").appendField(
        new Blockly.FieldLabel("to"),
        "EQUALS"
      );

      this.appendValueInput("VALUE")
        // .appendField(new Blockly.FieldLabel("="), "EQUALS")
        .setAlign(Blockly.inputs.Align.RIGHT);

      // Restore VALUE connection
      if (valueConnection) {
        const valueInput = this.getInput("VALUE");
        if (valueInput && valueInput.connection) {
          valueConnection.connect(valueInput.connection);
        }
      }
    }

    // Update button visibility in ELEMENTS input
    const elementsInput = this.getInput("ELEMENTS");
    if (elementsInput) {
      // Update showNextParam button visibility (hide if 9 or more elements)
      const showNextField = this.getField("SHOW_NEXT_PARAM");
      if (showNextField) {
        showNextField.setVisible(elementCount < 9);
      }

      // Update hideLastParam button visibility (hide if only 2 elements)
      const hideLastField = this.getField("HIDE_LAST_PARAM");
      if (hideLastField) {
        hideLastField.setVisible(elementCount > 2);
      }
    }
  },
};

/**
 * Helper function that initializes the block with the tuple element mutator.
 * @this {TuplesElementMutatorBlock}
 */
export const tuplesElementMutatorHelper = function (
  this: TuplesElementMutatorBlock
): void {
  // Initialize element count
  this.elementCount_ = 2;

  // Add the showNextParam and hideLastParam buttons to ELEMENTS input
  const elementsInput = this.getInput("ELEMENTS");
  if (elementsInput) {
    // Add showNextParam field
    elementsInput.appendField(createShowNextParamField(), "SHOW_NEXT_PARAM");

    // Add hideLastParam field
    elementsInput.appendField(createHideLastParamField(), "HIDE_LAST_PARAM");
  }

  // Add comma between the two initial elements
  if (this.elementCount_ === 2) {
    const element2Input = this.getInput("ELEMENT_2");
    if (element2Input) {
      element2Input.insertFieldAt(0, new Blockly.FieldLabel(","), "COMMA_2");
    }
  }

  // Define methods for adding and removing elements
  // These will be called by the field click handlers
  this.showNextParam = function () {
    if (this.elementCount_ >= 9) {
      return;
    }

    this.elementCount_ = (this.elementCount_ || 2) + 1;
    this.updateShape_();
  };

  this.hideLastParam = function () {
    if (this.elementCount_ <= 2) {
      return;
    }

    this.elementCount_ = Math.max(2, (this.elementCount_ || 2) - 1);
    this.updateShape_();
  };

  // Alias methods for compatibility
  this.addElement = this.showNextParam;
  this.removeElement = this.hideLastParam;

  // Initial update to set button visibility
  this.updateShape_();
};

/**
 * Register the tuple element mutator.
 * Call this function to register the mutator extension.
 */
export function registerTuplesElementMutator(): void {
  Blockly.Extensions.registerMutator(
    "tuples_element_mutator",
    tuplesElementMutator,
    tuplesElementMutatorHelper
  );
}
