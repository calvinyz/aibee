/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A mutator for class definition blocks that allows dynamic addition and removal of method statements.
 */

import * as Blockly from "blockly/core";
import {
  createAddMethodField,
  createRemoveMethodField,
} from "../fields/fields_cls_methods";

interface ClsDefMethodsMutatorBlock extends Blockly.Block {
  methodCount_: number;
  hasSuperclass_: boolean;
  updateShape_: (targetCount: number) => void;
  addMethod_: () => void;
  removeMethod_: () => void;
  updateAddRemoveButtons_: () => void;
  updateSuperclass_: (hasSuperclass: boolean) => void;
}

/**
 * The mutator for class definition blocks to manage methods
 */
export const clsDefMethodsMutator = {
  /**
   * Number of method inputs the block has
   */
  methodCount_: 0,

  /**
   * Whether the class has a superclass
   */
  hasSuperclass_: false,

  /**
   * Creates XML to represent the method count and superclass state
   * @returns XML storage element
   * @this {ClsDefMethodsMutatorBlock}
   */
  mutationToDom: function (this: ClsDefMethodsMutatorBlock): Element {
    const container = Blockly.utils.xml.createElement("mutation");
    container.setAttribute("methodcount", this.methodCount_.toString());
    container.setAttribute("hassuperclass", this.hasSuperclass_.toString());
    return container;
  },

  /**
   * Parses XML to restore the method count and superclass state
   * @param xmlElement XML storage element
   * @this {ClsDefMethodsMutatorBlock}
   */
  domToMutation: function (
    this: ClsDefMethodsMutatorBlock,
    xmlElement: Element
  ): void {
    const methodCount = parseInt(
      xmlElement.getAttribute("methodcount") || "0",
      10
    );
    const hasSuperclass = xmlElement.getAttribute("hassuperclass") === "true";
    this.updateShape_(methodCount);
    this.updateSuperclass_(hasSuperclass);
  },

  /**
   * Returns the state of this block as a JSON serializable object
   * @returns The state of this block
   * @this {ClsDefMethodsMutatorBlock}
   */
  saveExtraState: function (this: ClsDefMethodsMutatorBlock): {
    methodCount: number;
    hasSuperclass: boolean;
  } {
    return {
      methodCount: this.methodCount_,
      hasSuperclass: this.hasSuperclass_,
    };
  },

  /**
   * Applies the given state to this block
   * @param state The state to apply to this block
   * @this {ClsDefMethodsMutatorBlock}
   */
  loadExtraState: function (
    this: ClsDefMethodsMutatorBlock,
    state: { methodCount: number; hasSuperclass?: boolean }
  ): void {
    this.updateShape_(state.methodCount || 0);
    this.updateSuperclass_(state.hasSuperclass || false);
  },

  /**
   * Adds or removes method inputs until it reaches the target count
   * @param targetCount The target number of method inputs
   * @this {ClsDefMethodsMutatorBlock}
   * @private
   */
  updateShape_: function (
    this: ClsDefMethodsMutatorBlock,
    targetCount: number
  ): void {
    // Add methods
    while (this.methodCount_ < targetCount) {
      this.addMethod_();
    }
    // Remove methods
    while (this.methodCount_ > targetCount) {
      this.removeMethod_();
    }
    this.updateAddRemoveButtons_();
  },

  /**
   * Adds a method input statement
   * @this {ClsDefMethodsMutatorBlock}
   * @private
   */
  addMethod_: function (this: ClsDefMethodsMutatorBlock): void {
    this.methodCount_++;
    this.appendStatementInput(`METHOD_${this.methodCount_}`);
  },

  /**
   * Removes the last method input statement
   * @this {ClsDefMethodsMutatorBlock}
   * @private
   */
  removeMethod_: function (this: ClsDefMethodsMutatorBlock): void {
    if (this.methodCount_ > 0) {
      this.removeInput(`METHOD_${this.methodCount_}`);
      this.methodCount_--;
    }
  },

  /**
   * Updates the visibility of Add/Remove Method buttons and superclass checkbox
   * @this {ClsDefMethodsMutatorBlock}
   * @private
   */
  updateAddRemoveButtons_: function (this: ClsDefMethodsMutatorBlock): void {
    // Get or create the METHODS input
    const methodsInput = this.getInput("METHODS");
    const endClassNameRowInput = this.getInput("END_CLASS_NAME_ROW");
    if (!methodsInput || !endClassNameRowInput) return;

    // Add superclass checkbox to METHODS input
    if (!this.getField("HAS_SUPERCLASS")) {
      const superclassCheckbox = new Blockly.FieldCheckbox(false, (checked) => {
        const hasSuperclass = checked === true || checked === "TRUE";
        this.updateSuperclass_(hasSuperclass);
        return checked === true || checked === "TRUE" ? "TRUE" : "FALSE";
      });
      endClassNameRowInput.appendField(
        "Inherits from a super class",
        "SUPERCLASS_LABEL"
      );
      endClassNameRowInput.appendField(superclassCheckbox, "HAS_SUPERCLASS");
      endClassNameRowInput.appendField("  ", "SPACER1");
    }

    // Ensure Add Method button exists
    if (!this.getField("ADD_METHOD")) {
      const addMethodField = createAddMethodField();
      addMethodField.setOnClickHandler(() => {
        this.methodCount_++;
        this.addMethod_();
        this.updateAddRemoveButtons_();
      });
      methodsInput.appendField(addMethodField, "ADD_METHOD");
    }

    // Update Remove Method button - only show if there are methods to remove
    const removeMethodField = this.getField("REMOVE_METHOD");
    if (this.methodCount_ > 0 && !removeMethodField) {
      const newRemoveField = createRemoveMethodField();
      newRemoveField.setOnClickHandler(() => {
        this.removeMethod_();
        this.updateAddRemoveButtons_();
      });
      methodsInput.appendField(newRemoveField, "REMOVE_METHOD");
    } else if (this.methodCount_ === 0 && removeMethodField) {
      methodsInput.removeField("REMOVE_METHOD");
    }
  },

  /**
   * Updates the superclass input
   * @param hasSuperclass Whether to show superclass input
   * @this {ClsDefMethodsMutatorBlock}
   * @private
   */
  updateSuperclass_: function (
    this: ClsDefMethodsMutatorBlock,
    hasSuperclass: boolean
  ): void {
    this.hasSuperclass_ = hasSuperclass;

    // Get the SUPERCLASS_PLACEHOLDER input
    const classNameEndInput = this.getInput("END_CLASS_NAME_ROW");

    if (hasSuperclass) {
      // Create the value input for the superclass if it doesn't exist
      if (!this.getInput("SUPERCLASS")) {
        this.appendValueInput("SUPERCLASS")
          .setCheck(null)
          .setAlign(Blockly.inputs.Align.LEFT)
          .appendField("(", "PAREN_OPEN_LABEL");
        // Move it right after the END_CLASS_NAME_ROW
        this.moveInputBefore("SUPERCLASS", "END_CLASS_NAME_ROW");
      }
      if (!this.getInput("PAREN_CLOSE")) {
        this.appendDummyInput("PAREN_CLOSE").appendField(
          ")",
          "PAREN_CLOSE_LABEL"
        );
        this.moveInputBefore("PAREN_CLOSE", "END_CLASS_NAME_ROW");
      }
    } else {
      // Remove the superclass input if it exists
      if (this.getInput("SUPERCLASS")) {
        const superclassInput = this.getInput("SUPERCLASS");

        if (superclassInput) {
          // Remove the blocks connected to the superclass input
          if (superclassInput.connection) {
            const connection = superclassInput.connection;
            const superClassBlock = connection.targetBlock();
            if (superClassBlock) {
              superClassBlock.dispose(false);
            }
          }
          // Remove the fields from the superclass input
          superclassInput.removeField("PAREN_OPEN_LABEL");
          this.removeInput("SUPERCLASS");
        }

        const parenCloseInput = this.getInput("PAREN_CLOSE");
        if (parenCloseInput) {
          parenCloseInput.removeField("PAREN_CLOSE_LABEL");
          this.removeInput("PAREN_CLOSE");
        }
      }
    }

    // Update the checkbox state if it exists and differs from current value
    // Use a flag to prevent recursion
    const checkbox = this.getField("HAS_SUPERCLASS") as Blockly.FieldCheckbox;
    if (checkbox) {
      const currentValue = checkbox.getValue();
      const newValue = hasSuperclass.toString().toUpperCase();
      if (currentValue !== newValue) {
        // Temporarily disable the change handler to prevent recursion
        const originalValidator = checkbox.getValidator();
        checkbox.setValidator(null as any);
        checkbox.setValue(newValue);
        checkbox.setValidator(originalValidator as any);
      }
    }
  },
};

/**
 * Helper function that initializes the block with method management
 * @this {ClsDefMethodsMutatorBlock}
 */
export const clsDefMethodsMutatorHelper = function (
  this: ClsDefMethodsMutatorBlock
): void {
  // Initialize method count and superclass state
  this.methodCount_ = 0;
  this.hasSuperclass_ = false;

  // Set up the Add/Remove buttons and superclass checkbox
  this.updateAddRemoveButtons_();

  // Load existing methods and superclass from data if available
  if (this.data) {
    try {
      const blockData =
        typeof this.data === "string" ? JSON.parse(this.data) : this.data;

      if (blockData) {
        // Load methods
        if (typeof blockData.methodCount === "number") {
          const targetCount = blockData.methodCount;
          // Add method inputs for existing methods
          for (let i = 0; i < targetCount; i++) {
            this.addMethod_();
          }
        }

        // Load superclass state
        if (typeof blockData.hasSuperclass === "boolean") {
          this.updateSuperclass_(blockData.hasSuperclass);
        }

        this.updateAddRemoveButtons_();
      }
    } catch (e) {
      console.error("Failed to parse block data:", e);
    }
  }
};

/**
 * Registers the class definition methods mutator
 */
export function registerClsDefMethodsMutator(): void {
  Blockly.Extensions.registerMutator(
    "cls_def_methods_mutator",
    clsDefMethodsMutator,
    clsDefMethodsMutatorHelper
  );
}
