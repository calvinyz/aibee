/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A mutator for f_string blocks that allows dynamic addition of text fields and expression inputs.
 */

import * as Blockly from "blockly/core";

import {
  createAddTextField,
  createRemoveTextField,
  createAddExpressionField,
  createRemoveExpressionField,
} from "../fields/fields_f_text_expr";

interface FStringPart {
  type: "text" | "expression";
  value: string;
}

interface FStringMutatorBlock extends Blockly.Block {
  parts_: FStringPart[];
  partCount_: number;
  updateShape_: () => void;
  addText_: () => void;
  removeText_: () => void;
  addExpression_: () => void;
  removeExpression_: () => void;
  regenerateShape_: () => void;
}

/**
 * The mutator for f_string blocks
 */
export const fStringMutator = {
  /**
   * Array of parts (text or expression) in the f-string
   */
  parts_: [] as FStringPart[],

  /**
   * Total count of parts
   */
  partCount_: 0,

  /**
   * Creates XML to represent the f-string parts
   * @returns XML storage element
   * @this {FStringMutatorBlock}
   */
  mutationToDom: function (this: FStringMutatorBlock): Element {
    const container = Blockly.utils.xml.createElement("mutation");
    container.setAttribute("parts", JSON.stringify(this.parts_));
    return container;
  },

  /**
   * Parses XML to restore the f-string parts
   * @param xmlElement XML storage element
   * @this {FStringMutatorBlock}
   */
  domToMutation: function (
    this: FStringMutatorBlock,
    xmlElement: Element
  ): void {
    const partsStr = xmlElement.getAttribute("parts");
    if (partsStr) {
      try {
        this.parts_ = JSON.parse(partsStr);
        this.partCount_ = this.parts_.length;
        this.regenerateShape_();
      } catch (e) {
        console.error("Failed to parse parts:", e);
        this.parts_ = [];
        this.partCount_ = 0;
        this.regenerateShape_();
      }
    }
  },

  /**
   * Returns the state of this block as a JSON serializable object
   * @returns The state of this block
   * @this {FStringMutatorBlock}
   */
  saveExtraState: function (this: FStringMutatorBlock): {
    parts: FStringPart[];
  } {
    return {
      parts: this.parts_,
    };
  },

  /**
   * Applies the given state to this block
   * @param state The state to apply to this block
   * @this {FStringMutatorBlock}
   */
  loadExtraState: function (
    this: FStringMutatorBlock,
    state: { parts: FStringPart[] }
  ): void {
    this.parts_ = state.parts || [];
    this.partCount_ = this.parts_.length;
    this.regenerateShape_();
  },

  /**
   * Adds a text field to the f-string
   * @this {FStringMutatorBlock}
   */
  addText_: function (this: FStringMutatorBlock): void {
    const newPart: FStringPart = {
      type: "text",
      value: "text",
    };
    this.parts_.push(newPart);
    this.partCount_++;
    this.regenerateShape_();
  },

  /**
   * Removes the last text field from the f-string
   * @this {FStringMutatorBlock}
   */
  removeText_: function (this: FStringMutatorBlock): void {
    // Find the last text part and remove it
    for (let i = this.parts_.length - 1; i >= 0; i--) {
      if (this.parts_[i].type === "text") {
        this.parts_.splice(i, 1);
        this.partCount_--;
        this.regenerateShape_();
        break;
      }
    }
  },

  /**
   * Adds an expression input to the f-string
   * @this {FStringMutatorBlock}
   */
  addExpression_: function (this: FStringMutatorBlock): void {
    const newPart: FStringPart = {
      type: "expression",
      value: "",
    };
    this.parts_.push(newPart);
    this.partCount_++;
    this.regenerateShape_();
  },

  /**
   * Removes the last expression input from the f-string
   * @this {FStringMutatorBlock}
   */
  removeExpression_: function (this: FStringMutatorBlock): void {
    // Find the last expression part and remove it
    for (let i = this.parts_.length - 1; i >= 0; i--) {
      if (this.parts_[i].type === "expression") {
        this.parts_.splice(i, 1);
        this.partCount_--;
        this.regenerateShape_();
        break;
      }
    }
  },

  /**
   * Regenerates the entire shape of the block based on the parts array
   * @this {FStringMutatorBlock}
   */
  regenerateShape_: function (this: FStringMutatorBlock): void {
    // Get the TEMPLATE input
    const templateInput = this.getInput("TEMPLATE");
    if (!templateInput) {
      console.error("TEMPLATE input not found");
      return;
    }

    for (let i = 0; i <= this.partCount_; i++) {
      if (this.getInput(`TEXT_CONTAINER_${i}`)) {
        this.removeInput(`TEXT_CONTAINER_${i}`);
      } else {
        if (this.getInput(`EXPR_${i}`)) {
          this.removeInput(`EXPR_${i}`);
        }
        if (this.getInput(`BRACKET_CLOSE_${i}`)) {
          this.removeInput(`BRACKET_CLOSE_${i}`);
        }
      }
    }

    // Add opening quote
    if (!this.getInput("QUOTE_OPEN")) {
      this.appendDummyInput("QUOTE_OPEN").appendField('"');
    }

    // Add closing quote
    if (!this.getInput("QUOTE_CLOSE")) {
      this.appendDummyInput("QUOTE_CLOSE").appendField('"');
    }

    // Add fields for each part
    this.parts_.forEach((part, index) => {
      if (part.type === "text") {
        // Add text field
        const textField = new Blockly.FieldTextInput(part.value);
        textField.setValidator((newValue: string) => {
          if (this.parts_[index]) {
            this.parts_[index].value = newValue || "";
          }
          return newValue;
        });
        this.appendDummyInput(`TEXT_CONTAINER_${index}`).appendField(
          textField,
          `TEXT_${index}`
        );
        this.moveInputBefore(`TEXT_CONTAINER_${index}`, `QUOTE_CLOSE`);
      } else if (part.type === "expression") {
        // Add value input for expression
        this.appendValueInput(`EXPR_${index}`).appendField("{");
        this.appendDummyInput(`BRACKET_CLOSE_${index}`).appendField("}");
        this.moveInputBefore(`EXPR_${index}`, `QUOTE_CLOSE`);
        this.moveInputBefore(`BRACKET_CLOSE_${index}`, `QUOTE_CLOSE`);
      }
    });
  },

  /**
   * Updates the shape by ensuring control buttons are present
   * @this {FStringMutatorBlock}
   */
  updateShape_: function (this: FStringMutatorBlock): void {
    const templateInput = this.getInput("TEMPLATE");
    if (!templateInput) return;

    if (!this.getField("F")) {
      templateInput.appendField(new Blockly.FieldLabel("f"), "F");
    }

    // Ensure control buttons are present
    if (!this.getField("ADD_TEXT")) {
      const addTextField = createAddTextField();
      addTextField.setOnClickHandler(() => this.addText_());
      templateInput.appendField(addTextField, "ADD_TEXT");
    }

    if (!this.getField("REMOVE_TEXT")) {
      const removeTextField = createRemoveTextField();
      removeTextField.setOnClickHandler(() => this.removeText_());
      templateInput.appendField(removeTextField, "REMOVE_TEXT");
    }

    if (!this.getField("ADD_EXPRESSION")) {
      const addExprField = createAddExpressionField();
      addExprField.setOnClickHandler(() => this.addExpression_());
      templateInput.appendField(addExprField, "ADD_EXPRESSION");
    }

    if (!this.getField("REMOVE_EXPRESSION")) {
      const removeExprField = createRemoveExpressionField();
      removeExprField.setOnClickHandler(() => this.removeExpression_());
      templateInput.appendField(removeExprField, "REMOVE_EXPRESSION");
    }

    // Initial shape with just the quotes
    if (this.partCount_ === 0) {
      this.regenerateShape_();
    }
  },
};

/**
 * Helper function that initializes the f_string block
 * @this {FStringMutatorBlock}
 */
export const fStringMutatorHelper = function (this: FStringMutatorBlock): void {
  // Initialize parts array if it doesn't exist
  if (!this.parts_) {
    this.parts_ = [];
  }

  // Initialize part count
  this.partCount_ = this.parts_.length;

  // Set up the control buttons and initial shape
  this.updateShape_();

  // Load existing parts from data if available
  if (this.data) {
    try {
      const blockData =
        typeof this.data === "string" ? JSON.parse(this.data) : this.data;

      if (blockData && blockData.parts && Array.isArray(blockData.parts)) {
        this.parts_ = blockData.parts;
        this.partCount_ = this.parts_.length;
        this.regenerateShape_();
      }
    } catch (e) {
      console.error("Failed to parse block data:", e);
    }
  }
};

/**
 * Registers the f_string mutator
 */
export function registerFStringMutator(): void {
  Blockly.Extensions.registerMutator(
    "f_string_mutator",
    fStringMutator,
    fStringMutatorHelper
  );
}
