/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A mutator for blocks that can have a variable number of parameter definitions with default values.
 */

import * as Blockly from "blockly/core";
import {
  createShowNextOptionalParamField,
  createHideLastOptionalParamField,
} from "../fields/fields_optionalparam";
import {
  createShowNextRequiredParamField,
  createHideLastRequiredParamField,
} from "../fields/fields_requiredparam";

interface ParamsDefMutatorBlock extends Blockly.Block {
  optionalParams: Array<{ param_name: string; default_value: string }>;
  requiredParams: string[];
  optionalParamCount_: number;
  requiredParamCount_: number;
  topInput_?: Blockly.Input;
  updateShape_: (targetCount: number, requiredCount: number) => void;
  showNextOptionalParam: () => void;
  hideLastOptionalParam: () => void;
  showNextOptionalParam_: () => void;
  hideLastOptionalParam_: () => void;
  showNextRequiredParam: () => void;
  hideLastRequiredParam: () => void;
  showNextRequiredParam_: () => void;
  hideLastRequiredParam_: () => void;
  updateShowNextHideLast_: () => void;
}

/**
 * The mutator for blocks that can have a variable number of parameter definitions.
 */
export const functionsParamsDefMutator = {
  /**
   * Array of optional parameter definitions with names and default values.
   */
  optionalParams: [] as Array<{ param_name: string; default_value: string }>,

  /**
   * Array of required parameter names (without default values).
   */
  requiredParams: [] as string[],

  /**
   * Number of optional parameter inputs the block has.
   */
  optionalParamCount_: 0,

  /**
   * Number of required parameter inputs the block has.
   */
  requiredParamCount_: 0,

  /**
   * Creates XML to represent parameter definitions.
   * @returns XML storage element.
   * @this {ParamsDefMutatorBlock}
   */
  mutationToDom: function (this: ParamsDefMutatorBlock): Element {
    const container = Blockly.utils.xml.createElement("mutation");
    container.setAttribute(
      "optionalParams",
      JSON.stringify(this.optionalParams)
    );
    container.setAttribute(
      "requiredParams",
      JSON.stringify(this.requiredParams)
    );
    return container;
  },

  /**
   * Parses XML to restore the parameter definitions.
   * @param xmlElement XML storage element.
   * @this {ParamsDefMutatorBlock}
   */
  domToMutation: function (
    this: ParamsDefMutatorBlock,
    xmlElement: Element
  ): void {
    // Try both old and new attribute names for backwards compatibility
    const optionalParamsStr =
      xmlElement.getAttribute("optionalParams") ||
      xmlElement.getAttribute("params");
    const requiredParamsStr = xmlElement.getAttribute("requiredParams");

    if (optionalParamsStr) {
      try {
        this.optionalParams = JSON.parse(optionalParamsStr);
      } catch (e) {
        console.error("Failed to parse optionalParams:", e);
        this.optionalParams = [];
      }
    }

    if (requiredParamsStr) {
      try {
        this.requiredParams = JSON.parse(requiredParamsStr);
      } catch (e) {
        console.error("Failed to parse requiredParams:", e);
        this.requiredParams = [];
      }
    }

    this.updateShape_(this.optionalParams.length, this.requiredParams.length);
  },

  /**
   * Returns the state of this block as a JSON serializable object.
   * @returns The state of this block, ie the parameters array.tate
   * @this {ParamsDefMutatorBlock}
   */
  saveExtraState: function (this: ParamsDefMutatorBlock): {
    optionalParams: Array<{ param_name: string; default_value: string }>;
    requiredParams: string[];
  } {
    return {
      optionalParams: this.optionalParams,
      requiredParams: this.requiredParams,
    };
  },

  /**
   * Applies the given state to this block.
   * @param state The state to apply to this block, ie the parameters array.
   * @this {ParamsDefMutatorBlock}
   */
  loadExtraState: function (
    this: ParamsDefMutatorBlock,
    state: {
      optionalParams?: Array<{ param_name: string; default_value: string }>;
      params?: Array<{ param_name: string; default_value: string }>; // For backwards compatibility
      requiredParams?: string[];
    }
  ): void {
    // Use optionalParams if available, fallback to params for backwards compatibility
    this.optionalParams = state.optionalParams || state.params || [];
    this.requiredParams = state.requiredParams || [];
    this.updateShape_(this.optionalParams.length, this.requiredParams.length);
  },

  /**
   * Adds or removes inputs to the block until it reaches the target number of inputs.
   * @param targetCount The target number of optional parameter inputs for the block.
   * @param requiredCount The target number of required parameter inputs for the block.
   * @this {ParamsDefMutatorBlock}
   * @private
   */
  updateShape_: function (
    this: ParamsDefMutatorBlock,
    targetCount: number,
    requiredCount: number = 0
  ): void {
    // First handle required params
    while (this.requiredParamCount_ < requiredCount) {
      this.showNextRequiredParam();
    }
    while (this.requiredParamCount_ > requiredCount) {
      this.hideLastRequiredParam();
    }

    // Then handle optional params
    while (this.optionalParamCount_ < targetCount) {
      this.showNextOptionalParam();
    }
    while (this.optionalParamCount_ > targetCount) {
      this.hideLastOptionalParam();
    }
    this.updateShowNextHideLast_();
  },

  /**
   * Callback for the add optional parameter image. Adds an input to the end of the block and
   * updates the state of the remove parameter button.
   * @this {ParamsDefMutatorBlock}
   */
  showNextOptionalParam: function (this: ParamsDefMutatorBlock): void {
    this.showNextOptionalParam_();
    this.updateShowNextHideLast_();
  },

  /**
   * Callback for the remove optional parameter image. Removes an input from the end of the block
   * and updates the state of the remove parameter button.
   * @this {ParamsDefMutatorBlock}
   */
  hideLastOptionalParam: function (this: ParamsDefMutatorBlock): void {
    if (this.optionalParamCount_ === 0) {
      return;
    }
    this.hideLastOptionalParam_();
    this.updateShowNextHideLast_();
  },

  /**
   * Callback for adding a required parameter (without default value).
   * @this {ParamsDefMutatorBlock}
   */
  showNextRequiredParam: function (this: ParamsDefMutatorBlock): void {
    this.showNextRequiredParam_();
    this.updateShowNextHideLast_();
  },

  /**
   * Callback for removing the last required parameter.
   * @this {ParamsDefMutatorBlock}
   */
  hideLastRequiredParam: function (this: ParamsDefMutatorBlock): void {
    if (this.requiredParamCount_ === 0) {
      return;
    }
    this.hideLastRequiredParam_();
    this.updateShowNextHideLast_();
  },

  /**
   * Callback for the add optional parameter image.
   * Adds a comma (if not first param), parameter name field, equals label, and default value field.
   * @this {ParamsDefMutatorBlock}
   * @private
   */
  showNextOptionalParam_: function (this: ParamsDefMutatorBlock): void {
    // Add a new optional parameter with default values
    const newParam = {
      param_name: `param${this.optionalParamCount_ + 1}`,
      default_value: "None",
    };

    // Add to optionalParams array if it's a new parameter
    if (this.optionalParamCount_ >= this.optionalParams.length) {
      this.optionalParams.push(newParam);
    }

    const paramIndex = this.optionalParamCount_;
    const param = this.optionalParams[paramIndex];

    // Get the PARAMS input where we'll add the fields
    const paramsInput = this.getInput("PARAMS");
    if (!paramsInput) {
      console.error("PARAMS input not found");
      return;
    }

    // Calculate field insertion position
    let insertPosition = -1;

    // First, check if SHOW_NEXT_PARAM exists and find its position
    let showNextParamIndex = -1;
    let hideLastParamIndex = -1;

    for (let i = 0; i < paramsInput.fieldRow.length; i++) {
      const fieldName = paramsInput.fieldRow[i].name;
      if (fieldName === "SHOW_NEXT_PARAM") {
        showNextParamIndex = i;
      } else if (fieldName === "HIDE_LAST_PARAM") {
        hideLastParamIndex = i;
      }
    }

    // Determine insertion position based on parameter index
    if (paramIndex === 0) {
      // First parameter: insert after SHOW_NEXT_PARAM if it exists
      if (showNextParamIndex !== -1) {
        insertPosition = showNextParamIndex + 1;
      } else {
        insertPosition = 0;
      }
    } else {
      // Subsequent parameters: find the last parameter's default value field
      const lastParamDefaultFieldName = `DEFAULT_VALUE_${paramIndex - 1}`;
      for (let i = 0; i < paramsInput.fieldRow.length; i++) {
        if (paramsInput.fieldRow[i].name === lastParamDefaultFieldName) {
          insertPosition = i + 1;
          break;
        }
      }
    }

    // If we still haven't found a position, insert before HIDE_LAST_PARAM if it exists
    if (insertPosition === -1 && hideLastParamIndex !== -1) {
      insertPosition = hideLastParamIndex;
    }

    // If still not found, insert at the end
    if (insertPosition === -1) {
      insertPosition = paramsInput.fieldRow.length;
    }

    // Add comma if not first parameter
    if (paramIndex > 0) {
      paramsInput.insertFieldAt(
        insertPosition++,
        new Blockly.FieldLabel(","),
        `COMMA_${paramIndex}`
      );
    }

    // Add parameter name field
    const nameField = new Blockly.FieldTextInput(param.param_name);
    paramsInput.insertFieldAt(
      insertPosition++,
      nameField,
      `PARAM_NAME_${paramIndex}`
    );

    // Add equals label
    paramsInput.insertFieldAt(
      insertPosition++,
      new Blockly.FieldLabel("="),
      `EQUALS_${paramIndex}`
    );

    // Add default value field
    const valueField = new Blockly.FieldTextInput(param.default_value);
    paramsInput.insertFieldAt(
      insertPosition++,
      valueField,
      `DEFAULT_VALUE_${paramIndex}`
    );

    // Update the optional parameter count
    this.optionalParamCount_++;

    // Set validators to update optionalParams array when fields change
    nameField.setValidator((newValue: string) => {
      if (this.optionalParams[paramIndex]) {
        this.optionalParams[paramIndex].param_name = newValue || "";
      }
      return newValue;
    });

    valueField.setValidator((newValue: string) => {
      if (this.optionalParams[paramIndex]) {
        this.optionalParams[paramIndex].default_value = newValue || "";
      }
      return newValue;
    });
  },

  /**
   * Callback for the remove optional parameter image.
   * Removes the last optional parameter input.
   * @this {ParamsDefMutatorBlock}
   * @private
   */
  hideLastOptionalParam_: function (this: ParamsDefMutatorBlock): void {
    if (this.optionalParamCount_ > 0) {
      const paramIndex = this.optionalParamCount_ - 1;
      const paramsInput = this.getInput("PARAMS");

      if (!paramsInput) {
        console.error("PARAMS input not found");
        return;
      }

      // Remove the fields for this parameter
      // Remove in reverse order: default value, equals, param name, and comma (if exists)
      paramsInput.removeField(`DEFAULT_VALUE_${paramIndex}`);
      paramsInput.removeField(`EQUALS_${paramIndex}`);
      paramsInput.removeField(`PARAM_NAME_${paramIndex}`);

      // Remove comma if this parameter has one
      if (paramIndex > 0) {
        paramsInput.removeField(`COMMA_${paramIndex}`);
      }

      // Remove from optionalParams array
      this.optionalParams.pop();

      // Update the optional parameter count
      this.optionalParamCount_--;
    }
  },

  /**
   * Adds a required parameter field (without default value).
   * @this {ParamsDefMutatorBlock}
   * @private
   */
  showNextRequiredParam_: function (this: ParamsDefMutatorBlock): void {
    // Add a new required parameter
    const newParamName = `param${this.requiredParamCount_ + 1}`;

    // Add to requiredParams array if it's a new parameter
    if (this.requiredParamCount_ >= this.requiredParams.length) {
      this.requiredParams.push(newParamName);
    }

    const paramIndex = this.requiredParamCount_;
    const paramName = this.requiredParams[paramIndex];

    // Get the PARAMS input where we'll add the fields
    const paramsInput = this.getInput("PARAMS");
    if (!paramsInput) {
      console.error("PARAMS input not found");
      return;
    }

    // Calculate field insertion position - required params come before optional params
    let insertPosition = -1;

    // Find where to insert: after the last required param but before the first optional param
    if (paramIndex === 0) {
      // First required parameter: insert at the beginning (after any control buttons)
      // Look for SHOW_NEXT_REQUIRED_PARAM button
      let showNextReqdIndex = -1;
      let hideLastReqdIndex = -1;
      for (let i = 0; i < paramsInput.fieldRow.length; i++) {
        const fieldName = paramsInput.fieldRow[i].name;
        if (fieldName === "SHOW_NEXT_REQUIRED_PARAM") {
          showNextReqdIndex = i;
        } else if (fieldName === "HIDE_LAST_REQUIRED_PARAM") {
          hideLastReqdIndex = i;
        }
      }
      // Insert after the buttons if they exist
      if (hideLastReqdIndex !== -1) {
        insertPosition = hideLastReqdIndex + 1;
      } else if (showNextReqdIndex !== -1) {
        insertPosition = showNextReqdIndex + 1;
      } else {
        insertPosition = 0;
      }
    } else {
      // Subsequent required parameters: find the last required parameter field
      const lastReqdParamFieldName = `REQD_PARAM_NAME_${paramIndex - 1}`;
      for (let i = 0; i < paramsInput.fieldRow.length; i++) {
        if (paramsInput.fieldRow[i].name === lastReqdParamFieldName) {
          insertPosition = i + 1;
          break;
        }
      }
    }

    // If still not found, insert before the first optional param if it exists
    if (insertPosition === -1 && this.optionalParamCount_ > 0) {
      const firstOptParamFieldName = `PARAM_NAME_0`;
      for (let i = 0; i < paramsInput.fieldRow.length; i++) {
        if (paramsInput.fieldRow[i].name === firstOptParamFieldName) {
          // Insert before the comma that precedes the first optional param
          insertPosition = i - 1;
          break;
        }
      }
    }

    // If still not found, insert at the end of the field row
    if (insertPosition === -1) {
      insertPosition = paramsInput.fieldRow.length;
    }

    // Add comma if not first parameter overall
    if (paramIndex > 0 || this.optionalParamCount_ > 0) {
      paramsInput.insertFieldAt(
        insertPosition++,
        new Blockly.FieldLabel(","),
        `REQD_COMMA_${paramIndex}`
      );
    }

    // Add required parameter name field
    const nameField = new Blockly.FieldTextInput(paramName);
    paramsInput.insertFieldAt(
      insertPosition++,
      nameField,
      `REQD_PARAM_NAME_${paramIndex}`
    );

    // Update the required parameter count
    this.requiredParamCount_++;

    // Set validator to update requiredParams array when field changes
    nameField.setValidator((newValue: string) => {
      if (this.requiredParams[paramIndex] !== undefined) {
        this.requiredParams[paramIndex] = newValue || "";
      }
      return newValue;
    });
  },

  /**
   * Removes the last required parameter field.
   * @this {ParamsDefMutatorBlock}
   * @private
   */
  hideLastRequiredParam_: function (this: ParamsDefMutatorBlock): void {
    if (this.requiredParamCount_ > 0) {
      const paramIndex = this.requiredParamCount_ - 1;
      const paramsInput = this.getInput("PARAMS");

      if (!paramsInput) {
        console.error("PARAMS input not found");
        return;
      }

      // Remove the required param name field
      paramsInput.removeField(`REQD_PARAM_NAME_${paramIndex}`);

      // Remove comma if this parameter has one
      if (paramIndex > 0 || this.optionalParamCount_ > 0) {
        paramsInput.removeField(`REQD_COMMA_${paramIndex}`);
      }

      // Remove from requiredParams array
      this.requiredParams.pop();

      // Update the required parameter count
      this.requiredParamCount_--;
    }
  },

  /**
   * Makes it so the remove parameter button is visible iff there is an input available to remove.
   * Also manages the show next parameter button.
   * @this {ParamsDefMutatorBlock}
   * @private
   */
  updateShowNextHideLast_: function (this: ParamsDefMutatorBlock): void {
    const paramsInput = this.getInput("PARAMS");
    if (!paramsInput) return;

    // Get all the field references
    const hideLastOptionalParamField = this.getField(
      "HIDE_LAST_OPTIONAL_PARAM"
    );
    const showNextOptionalParamField = this.getField(
      "SHOW_NEXT_OPTIONAL_PARAM"
    );
    const showNextRequiredParamField = this.getField(
      "SHOW_NEXT_REQUIRED_PARAM"
    );
    const hideLastRequiredParamField = this.getField(
      "HIDE_LAST_REQUIRED_PARAM"
    );

    // Position indices - we want the order to be:
    // ( [showNextReqd] [hideLastReqd] required_params, [showNext] [hideLast] optional_params )

    // The opening parenthesis is in the block's message template, not in the PARAMS input
    // So we start at position 0 for adding buttons
    let currentPos = 3;

    // Show next required param button
    if (!showNextRequiredParamField) {
      paramsInput.insertFieldAt(
        currentPos++,
        createShowNextRequiredParamField(),
        "SHOW_NEXT_REQUIRED_PARAM"
      );
    } else {
      currentPos++;
    }

    // Hide last required param button (only if there are required params)
    if (!hideLastRequiredParamField && this.requiredParamCount_ > 0) {
      paramsInput.insertFieldAt(
        currentPos++,
        createHideLastRequiredParamField(),
        "HIDE_LAST_REQUIRED_PARAM"
      );
    } else if (hideLastRequiredParamField && this.requiredParamCount_ === 0) {
      paramsInput.removeField("HIDE_LAST_REQUIRED_PARAM");
    } else if (hideLastRequiredParamField) {
      currentPos++;
    }

    // Find position after all required params but before optional params
    let optionalParamsStartIndex = -1;

    // Look for the first optional param field
    if (this.optionalParamCount_ > 0) {
      for (let i = currentPos; i < paramsInput.fieldRow.length; i++) {
        if (
          paramsInput.fieldRow[i].name === "PARAM_NAME_0" ||
          paramsInput.fieldRow[i].name === "COMMA_0"
        ) {
          // If we found comma_0, the param_name_0 is right after it
          if (paramsInput.fieldRow[i].name === "COMMA_0") {
            optionalParamsStartIndex = i;
          } else {
            // Found param_name_0, so check if there's a comma before it
            optionalParamsStartIndex = i - 1;
            if (
              optionalParamsStartIndex >= 0 &&
              paramsInput.fieldRow[optionalParamsStartIndex].name !== `COMMA_0`
            ) {
              optionalParamsStartIndex = i;
            }
          }
          break;
        }
      }
    }

    // Position for optional param buttons
    let optionalButtonsPos = optionalParamsStartIndex;
    if (optionalButtonsPos === -1) {
      // No optional params yet, position at the end of field row
      optionalButtonsPos = paramsInput.fieldRow.length;
    }

    // Add/update optional param buttons
    if (optionalButtonsPos !== -1) {
      // Show next optional param button
      if (!showNextOptionalParamField) {
        paramsInput.insertFieldAt(
          optionalButtonsPos,
          createShowNextOptionalParamField(),
          "SHOW_NEXT_OPTIONAL_PARAM"
        );
        optionalButtonsPos++;
      }

      // Hide last optional param button (only if there are optional params)
      if (!hideLastOptionalParamField && this.optionalParamCount_ > 0) {
        // Find the position after all optional params
        let afterOptionalParams = optionalButtonsPos;
        for (let i = optionalButtonsPos; i < paramsInput.fieldRow.length; i++) {
          if (paramsInput.fieldRow[i].name?.startsWith("DEFAULT_VALUE_")) {
            afterOptionalParams = i + 1;
          }
        }
        paramsInput.insertFieldAt(
          afterOptionalParams,
          createHideLastOptionalParamField(),
          "HIDE_LAST_OPTIONAL_PARAM"
        );
      } else if (hideLastOptionalParamField && this.optionalParamCount_ === 0) {
        paramsInput.removeField("HIDE_LAST_OPTIONAL_PARAM");
      }
    }
  },
};

/**
 * Helper function that initializes the block with the parameter definition fields.
 * @this {ParamsDefMutatorBlock}
 */
export const functionsParamsDefMutatorHelper = function (
  this: ParamsDefMutatorBlock
): void {
  // Initialize params arrays if they don't exist
  if (!this.optionalParams) {
    this.optionalParams = [];
  }
  if (!this.requiredParams) {
    this.requiredParams = [];
  }

  // Initialize param counts
  this.optionalParamCount_ = 0;
  this.requiredParamCount_ = 0;

  // First, set up the show/hide buttons
  this.updateShowNextHideLast_();

  // Load existing parameters from data if available
  if (this.data) {
    try {
      const blockData =
        typeof this.data === "string" ? JSON.parse(this.data) : this.data;

      // Load required parameters first
      if (
        blockData &&
        blockData.requiredParams &&
        Array.isArray(blockData.requiredParams)
      ) {
        this.requiredParams = blockData.requiredParams;

        // Add fields for each existing required parameter
        for (let i = 0; i < this.requiredParams.length; i++) {
          this.showNextRequiredParam_();
        }
      }

      // Then load optional parameters with default values
      // Check both new and old property names for backwards compatibility
      const optionalParamsData = blockData.optionalParams || blockData.params;
      if (
        blockData &&
        optionalParamsData &&
        Array.isArray(optionalParamsData)
      ) {
        this.optionalParams = optionalParamsData;

        // Add fields for each existing optional parameter
        for (let i = 0; i < this.optionalParams.length; i++) {
          this.showNextOptionalParam_();
        }
      }
    } catch (e) {
      console.error("Failed to parse block data:", e);
    }
  }
};

/**
 * Registers the parameter definition mutator.
 */
export function registerFunctionsParamsDefMutator(): void {
  Blockly.Extensions.registerMutator(
    "functions_def_params_mutator",
    functionsParamsDefMutator,
    functionsParamsDefMutatorHelper
  );
}
