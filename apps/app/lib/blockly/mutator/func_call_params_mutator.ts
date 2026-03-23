/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Custom mutator for dynamically created function call blocks.
 * This is a simplified version that only handles value inputs for parameters.
 */

import * as Blockly from "blockly/core";

import {
  createHideLastParamField,
  createShowNextParamField,
} from "../fields/fields_param";

/**
 * Type definition for blocks that have the custom call params mutator.
 */
interface FuncCallParamsMutatorBlock extends Blockly.Block {
  paramCount_: number;
  showNextParam: () => void;
  hideLastParam: () => void;
  updateShape_: (targetCount: number) => void;
  updateButtons_: () => void;
}

/**
 * The custom mutator for function call blocks with dynamic parameters.
 */
export const funcCallParamsMutator = {
  /**
   * Number of parameter inputs the block has.
   */
  paramCount_: 0,

  /**
   * Creates XML to represent number of parameter inputs.
   * @returns XML storage element.
   * @this {CustomParamsMutatorBlock}
   */
  mutationToDom: function (this: FuncCallParamsMutatorBlock): Element {
    const container = Blockly.utils.xml.createElement("mutation");
    container.setAttribute("params", String(this.paramCount_));
    return container;
  },

  /**
   * Parses XML to restore the parameter inputs.
   * @param xmlElement XML storage element.
   * @this {CustomParamsMutatorBlock}
   */
  domToMutation: function (
    this: FuncCallParamsMutatorBlock,
    xmlElement: Element
  ): void {
    const targetCount = parseInt(xmlElement.getAttribute("params") || "0", 10);
    this.paramCount_ = 0;
    this.updateShape_(targetCount);
  },

  /**
   * Returns the state of this block as a JSON serializable object.
   * @returns The state of this block.
   * @this {CustomParamsMutatorBlock}
   */
  saveExtraState: function (this: FuncCallParamsMutatorBlock): {
    paramCount: number;
  } {
    return {
      paramCount: this.paramCount_,
    };
  },

  /**
   * Applies the given state to this block.
   * @param state The state to apply to this block.
   * @this {CustomParamsMutatorBlock}
   */
  loadExtraState: function (
    this: FuncCallParamsMutatorBlock,
    state: { paramCount: number }
  ): void {
    this.paramCount_ = 0;
    this.updateShape_(state.paramCount || 0);
  },

  /**
   * Updates the shape of the block to have the target number of inputs.
   * @param targetCount The target number of inputs for the block.
   * @this {CustomParamsMutatorBlock}
   * @private
   */
  updateShape_: function (
    this: FuncCallParamsMutatorBlock,
    targetCount: number
  ): void {
    // Add inputs
    while (this.paramCount_ < targetCount) {
      this.showNextParam();
    }
    // Remove inputs
    while (this.paramCount_ > targetCount) {
      this.hideLastParam();
    }

    // Update add/remove buttons visibility
    this.updateButtons_();
  },

  /**
   * Adds a parameter input to the block.
   * @this {CustomParamsMutatorBlock}
   */
  showNextParam: function (this: FuncCallParamsMutatorBlock): void {
    const inputName = `PARAM_${this.paramCount_}`;

    // Add a value input for the parameter
    const input = this.appendValueInput(inputName);

    // Add comma for parameters after the first
    if (this.paramCount_ > 0) {
      input.appendField(", ");
    }

    this.moveInputBefore(inputName, "PAREN_CLOSE");

    this.paramCount_++;
    this.updateButtons_();
  },

  /**
   * Removes the last parameter input from the block.
   * @this {CustomParamsMutatorBlock}
   */
  hideLastParam: function (this: FuncCallParamsMutatorBlock): void {
    if (this.paramCount_ === 0) {
      return;
    }

    this.paramCount_--;
    const inputName = `PARAM_${this.paramCount_}`;

    // Remove the input
    if (this.getInput(inputName)) {
      this.removeInput(inputName);
    }

    this.updateButtons_();
  },

  /**
   * Updates the visibility of add/remove parameter buttons.
   * @this {CustomParamsMutatorBlock}
   * @private
   */
  updateButtons_: function (this: FuncCallParamsMutatorBlock): void {
    // Get or create the PARAMS input
    let paramsInput = this.getInput("PARAMS");
    if (!paramsInput) {
      return;
    }

    // Remove existing buttons
    const showField = this.getField("SHOW_NEXT_PARAM");
    const hideField = this.getField("HIDE_LAST_PARAM");

    if (showField) {
      paramsInput.removeField("SHOW_NEXT_PARAM");
    }
    if (hideField) {
      paramsInput.removeField("HIDE_LAST_PARAM");
    }

    // Always show the add button (you might want to limit this)
    const showButton = createShowNextParamField();
    showButton.setTooltip("Add parameter");
    paramsInput.appendField(showButton, "SHOW_NEXT_PARAM");

    // Add hide button if there are parameters
    if (this.paramCount_ > 0) {
      const hideButton = createHideLastParamField();
      hideButton.setTooltip("Remove last parameter");
      paramsInput.appendField(hideButton, "HIDE_LAST_PARAM");

      // // Set click handler
      // (hideButton as any).setOnClickHandler(() => {
      //   this.hideLastParam();
      // });
    }

    // // Set click handler
    // (showButton as any).setOnClickHandler(() => {
    //   this.showNextParam();
    // });
  },
};

/**
 * Helper function to handle initialization when the block is created.
 * This should be called when a block with this mutator is instantiated.
 */
const funcCallParamsMutatorHelper = function (
  this: FuncCallParamsMutatorBlock
) {
  // Initialize param count
  this.paramCount_ = 0;

  if (!this.getInput("PAREN_CLOSE")) {
    const parenClose = this.appendDummyInput("PAREN_CLOSE");
    parenClose.appendField(")");
  }

  // Initialize buttons
  this.updateButtons_();

  // If block has data with parameters, initialize them
  const blockData = this.data;
  if (blockData) {
    let paramData;
    if (typeof blockData === "string") {
      try {
        paramData = JSON.parse(blockData);
      } catch (e) {
        paramData = blockData;
      }
    } else {
      paramData = blockData;
    }

    // Count total parameters
    let totalParams = 0;
    if (paramData && paramData.required_params) {
      totalParams += paramData.required_params.length;
    }
    if (paramData && paramData.optional_params) {
      totalParams += paramData.optional_params.length;
    }

    // Initialize the shape with the correct number of parameters
    if (totalParams > 0 && this.paramCount_ === 0) {
      this.updateShape_(totalParams);
    }
  }
};

/**
 * Register the mutator with Blockly.
 */
export function registerFuncCallParamsMutator() {
  Blockly.Extensions.registerMutator(
    "functions_call_params_mutator",
    funcCallParamsMutator,
    funcCallParamsMutatorHelper
  );
}
