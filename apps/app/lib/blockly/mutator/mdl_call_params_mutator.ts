/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A mutator for blocks that can have a variable number of parameters.
 */

import * as Blockly from "blockly/core";
import {
  createHideLastParamField,
  createShowNextParamField,
} from "../fields/fields_param";
import {
  createHideLastFlexParamField,
  createShowNextFlexParamField,
} from "../fields/fields_flexparam";
import {
  createFieldInputSwitchField,
  createDisplayNameSwitchField,
  createSuperClassSwitchField,
} from "../fields/fields_mdl_switch";

interface ParamsMutatorBlock extends Blockly.Block {
  paramCount_: number;
  paramInputs_: number[];
  flexParamCount_: number;
  displayName_?: string;
  currentImportFormat_?: number;
  topInput_?: Blockly.Input;
  isSuperClass_?: boolean;
  updateShape_: (targetCount: number) => void;
  showNextParam: () => void;
  hideCurParam: () => void;
  showNextParam_: () => void;
  hideLastParam_: () => void;
  showNextFlexParam: () => void;
  hideLastFlexParam: () => void;
  showNextFlexParam_: () => void;
  hideLastFlexParam_: () => void;
  updateShowNextHideLast_: () => void;
  updateFlexParamButtons_: () => void;
  toggleFieldInput_: (paramIndex: number) => void;
  switchDisplayName_?: () => void;
  toggleSuperClass_?: () => void;
  configParams_?: () => void;
  removeParams_?: () => void;
  hasStarParam_: () => boolean;
  createFlexParams_?: () => void;
}

/**
 * The mutator for blocks that can have a variable number of parameters.
 */
export const modulesCallParamsMutator = {
  /**
   * Number of parameter inputs the block has.
   */
  paramCount_: 0,

  /**
   * Array of indices of parameters that have been switched to inputs.
   */
  paramInputs_: [] as number[],

  /**
   * Number of flex parameter inputs (for '*' params).
   */
  flexParamCount_: 0,

  /**
   * Current display name for the block.
   */
  displayName_: undefined as string | undefined,

  /**
   * Current import format index.
   */
  currentImportFormat_: 0,

  /**
   * Whether this class block is used as a super class (without parentheses).
   */
  isSuperClass_: false,

  /**
   * Creates XML to represent number of parameter inputs.
   * @returns XML storage element.
   * @this {ParamMutatorBlock}
   */
  mutationToDom: function (this: ParamsMutatorBlock): Element {
    const container = Blockly.utils.xml.createElement("mutation");
    container.setAttribute("params", String(this.paramCount_));
    container.setAttribute(
      "paramInputs",
      JSON.stringify(this.paramInputs_ || [])
    );
    if (this.displayName_) {
      container.setAttribute("displayName", this.displayName_);
    }
    if (this.currentImportFormat_ !== undefined) {
      container.setAttribute("importFormat", String(this.currentImportFormat_));
    }
    if (this.isSuperClass_) {
      container.setAttribute("isSuperClass", "true");
    }
    if (this.flexParamCount_ > 0) {
      container.setAttribute("flexParams", String(this.flexParamCount_));
    }
    return container;
  },

  /**
   * Parses XML to restore the parameter inputs.
   * @param xmlElement XML storage element.
   * @this {ParamMutatorBlock}
   */
  domToMutation: function (
    this: ParamsMutatorBlock,
    xmlElement: Element
  ): void {
    const targetCount = parseInt(xmlElement.getAttribute("params") || "0", 10);
    const paramInputsStr = xmlElement.getAttribute("paramInputs");
    if (paramInputsStr) {
      try {
        this.paramInputs_ = JSON.parse(paramInputsStr);
      } catch (e) {
        this.paramInputs_ = [];
      }
    }

    // Restore display name
    const displayName = xmlElement.getAttribute("displayName");
    if (displayName) {
      this.displayName_ = displayName;
    }

    // Restore import format index
    const importFormat = xmlElement.getAttribute("importFormat");
    if (importFormat) {
      this.currentImportFormat_ = parseInt(importFormat, 10);
    }

    // Restore isSuperClass flag
    this.isSuperClass_ = xmlElement.getAttribute("isSuperClass") === "true";

    // Restore flexParamCount
    const flexParams = xmlElement.getAttribute("flexParams");
    if (flexParams) {
      this.flexParamCount_ = parseInt(flexParams, 10);
    } else {
      this.flexParamCount_ = 0;
    }

    this.updateShape_(targetCount);

    // Update display name field after shape is updated
    if (this.displayName_) {
      const displayField = this.getField("DISPLAY_NAME");
      if (displayField) {
        displayField.setValue(this.displayName_);
      }
    }

    // Bind flex param methods if needed
    if (!this.hasStarParam_) {
      this.hasStarParam_ = modulesCallParamsMutator.hasStarParam_;
    }
    if (!this.showNextFlexParam_) {
      this.showNextFlexParam_ = modulesCallParamsMutator.showNextFlexParam_;
    }
    if (!this.hideLastFlexParam_) {
      this.hideLastFlexParam_ = modulesCallParamsMutator.hideLastFlexParam_;
    }
    if (!this.updateFlexParamButtons_) {
      this.updateFlexParamButtons_ =
        modulesCallParamsMutator.updateFlexParamButtons_;
    }

    // Create flex param inputs when flexParamCount > 0
    // This handles blocks loaded from XML with star param arguments
    if (this.flexParamCount_ > 0 && this.hasStarParam_()) {
      if (!this.createFlexParams_) {
        this.createFlexParams_ = modulesCallParamsMutator.createFlexParams_;
      }
      this.createFlexParams_();
    }

    // Update py_import based on currentImportFormat when loading from XML
    if (
      this.currentImportFormat_ !== undefined &&
      this.currentImportFormat_ >= 0
    ) {
      const formats = getImportFormats(this.data);

      if (formats.length > this.currentImportFormat_) {
        const currentFormat = formats[this.currentImportFormat_];

        // Update py_import in block data for code generation
        if (this.data && typeof this.data === "object") {
          (this.data as any).py_import = currentFormat.pyImport;
        }
      }
    }
  },

  /**
   * Returns the state of this block as a JSON serializable object.
   * @returns The state of this block, ie the parameter count.
   * @this {ParamMutatorBlock}
   */
  saveExtraState: function (this: ParamsMutatorBlock): {
    paramCount: number;
    paramInputs: number[];
    flexParamCount?: number;
    displayName?: string;
    currentImportFormat?: number;
    isSuperClass?: boolean;
  } {
    const state: any = {
      paramCount: this.paramCount_,
      paramInputs: this.paramInputs_ || [],
      displayName: this.displayName_,
      currentImportFormat: this.currentImportFormat_,
      isSuperClass: this.isSuperClass_ || false,
    };
    if (this.flexParamCount_ > 0) {
      state.flexParamCount = this.flexParamCount_;
    }
    return state;
  },

  loadExtraState: function (
    this: ParamsMutatorBlock,
    state: {
      paramCount: number;
      paramInputs?: number[];
      flexParamCount?: number;
      displayName?: string;
      currentImportFormat?: number;
      isSuperClass?: boolean;
    }
  ): void {
    this.paramInputs_ = state.paramInputs || [];
    this.flexParamCount_ = state.flexParamCount || 0;
    this.displayName_ = state.displayName;
    this.currentImportFormat_ = state.currentImportFormat || 0;
    this.isSuperClass_ = state.isSuperClass || false;
    this.updateShape_(state.paramCount);

    // Update display name field if it exists
    if (this.displayName_) {
      const displayField = this.getField("DISPLAY_NAME");
      if (displayField) {
        displayField.setValue(this.displayName_);
      }
    }

    if (this.isSuperClass_) {
      if (!this.removeParams_) {
        this.removeParams_ = modulesCallParamsMutator.removeParams_;
      }
      this.removeParams_.call(this);
    }

    // Bind flex param methods if needed
    if (!this.hasStarParam_) {
      this.hasStarParam_ = modulesCallParamsMutator.hasStarParam_;
    }
    if (!this.showNextFlexParam_) {
      this.showNextFlexParam_ = modulesCallParamsMutator.showNextFlexParam_;
    }
    if (!this.hideLastFlexParam_) {
      this.hideLastFlexParam_ = modulesCallParamsMutator.hideLastFlexParam_;
    }
    if (!this.updateFlexParamButtons_) {
      this.updateFlexParamButtons_ =
        modulesCallParamsMutator.updateFlexParamButtons_;
    }

    // Create flex param inputs when flexParamCount > 0
    // This handles blocks loaded from JSON with star param arguments
    if (this.flexParamCount_ > 0 && this.hasStarParam_()) {
      if (!this.createFlexParams_) {
        this.createFlexParams_ = modulesCallParamsMutator.createFlexParams_;
      }
      this.createFlexParams_();
    }

    // Update py_import based on currentImportFormat when loading
    if (this.currentImportFormat_ > 0) {
      this.currentImportFormat_--;
      this.switchDisplayName_?.call(this);
    }
  },

  /**
   * Adds inputs to the block until it reaches the target number of inputs.
   * @param targetCount The target number of inputs for the block.
   * @this {ParamMutatorBlock}
   * @private
   */
  updateShape_: function (this: ParamsMutatorBlock, targetCount: number): void {
    while (this.paramCount_ < targetCount) {
      this.showNextParam();
    }
    while (this.paramCount_ > targetCount) {
      this.hideCurParam();
    }
    this.updateShowNextHideLast_();

    // Note: Flex params are already handled in domToMutation/loadExtraState
    // We don't need to recreate them here
  },

  /**
   * Callback for the add parameter image. Adds an input to the end of the block and
   * updates the state of the remove parameter button.
   * @this {ParamMutatorBlock}
   */
  showNextParam: function (this: ParamsMutatorBlock): void {
    this.showNextParam_();
    this.updateShowNextHideLast_();
  },

  /**
   * Callback for the remove parameter image. Removes an input from the end of the block
   * and updates the state of the remove parameter button.
   * @this {ParamMutatorBlock}
   */
  hideLastParam: function (this: ParamsMutatorBlock): void {
    if (this.paramCount_ === 0) {
      return;
    }
    this.hideLastParam_();
    this.updateShowNextHideLast_();
  },

  /**
   * Toggles a parameter between field and value input
   * @param paramIndex The index of the parameter to toggle
   * @this {ParamMutatorBlock}
   * @private
   */
  toggleFieldInput_: function (
    this: ParamsMutatorBlock,
    paramIndex: number
  ): void {
    const blockData = getBlockData(this.data);
    if (
      !blockData ||
      !blockData.optional_params ||
      paramIndex >= blockData.optional_params.length
    ) {
      return;
    }

    const curParam = blockData.optional_params[paramIndex];
    const inputName = "PARAM_" + curParam.name;
    const isCurrentlyInput = this.paramInputs_.includes(paramIndex);

    // Remove the current input
    if (this.getInput(inputName)) {
      this.removeInput(inputName);
    }

    // Add end row if needed
    if (paramIndex > 0) {
      try {
        if (this.getInput("END_ROW_" + (paramIndex + 1))) {
          this.removeInput("END_ROW_" + (paramIndex + 1));
        }
      } catch (e) {
        // Input might not exist
      }
    }

    const optionalParamLabel =
      paramIndex > 0 ? ", " + curParam.name : curParam.name;

    if (isCurrentlyInput) {
      // Switch from input back to field
      this.paramInputs_ = this.paramInputs_.filter((i) => i !== paramIndex);

      // Re-create the field based on the original type
      if (curParam.type === "field_variable") {
        this.appendDummyInput(inputName)
          .appendField(
            new Blockly.FieldLabel(optionalParamLabel + "="),
            "label_" + curParam.name
          )
          .appendField(new Blockly.FieldVariable(curParam.name), curParam.name);
      } else if (curParam.type === "field_dropdown") {
        this.appendDummyInput(inputName)
          .appendField(
            new Blockly.FieldLabel(optionalParamLabel + "="),
            "label_" + curParam.name
          )
          .appendField(
            new Blockly.FieldDropdown(
              curParam.options || [["option1", "OPTION1"]]
            ),
            curParam.name
          );
      } else if (curParam.type === "field_input") {
        this.appendDummyInput(inputName)
          .appendField(
            new Blockly.FieldLabel(optionalParamLabel + "="),
            "label_" + curParam.name
          )
          .appendField(
            new Blockly.FieldTextInput(curParam.text || ""),
            curParam.name
          );
      } else if (curParam.type === "field_number") {
        this.appendDummyInput(inputName)
          .appendField(
            new Blockly.FieldLabel(optionalParamLabel + "="),
            "label_" + curParam.name
          )
          .appendField(
            new Blockly.FieldNumber(curParam.value || 0),
            curParam.name
          );
      } else if (curParam.type === "field_checkbox") {
        this.appendDummyInput(inputName)
          .appendField(
            new Blockly.FieldLabel(optionalParamLabel + "="),
            "label_" + curParam.name
          )
          .appendField(
            new Blockly.FieldCheckbox(curParam.checked || false),
            curParam.name
          );
      }
    } else {
      // Switch from field to input
      this.paramInputs_.push(paramIndex);

      // Create a value input
      this.appendValueInput(inputName)
        .setCheck(null)
        .appendField(
          new Blockly.FieldLabel(optionalParamLabel + "="),
          "label_" + curParam.name
        );
    }

    // Add the switch field
    const switchField = createFieldInputSwitchField(paramIndex);
    switchField.setOnClickHandler(() => {
      this.toggleFieldInput_(paramIndex);
    });
/*
    this.getInput(inputName)?.appendField(
      switchField,
      "switch_" + curParam.name
    );
*/  

    // Re-add end row if needed
    if (paramIndex > 0) {
      if (!this.getInput("END_ROW_" + (paramIndex + 1))) {
        this.appendEndRowInput("END_ROW_" + (paramIndex + 1));
      }
    }

    // Move RIGHT_PAREN to the end
    this.removeInput("RIGHT_PAREN");
    this.appendDummyInput("RIGHT_PAREN").appendField(
      new Blockly.FieldLabel(")")
    );

    if (this.workspace) {
      this.workspace.fireChangeListener(
        new Blockly.Events.BlockChange(this, "mutation", null, null, null)
      );
    }
  },

  /**
   * Callback for the add parameter image.
   * Inserts a value input or a field and a dummy input based on the current element of params.
   * If the type field of the current element of params1 is "input_value", a value input is inserted.
   * If the type field of the current element of params1 is "field", a field is inserted into a dummy input.
   * Increments the parameter count.
   * @this {ParamMutatorBlock}
   * @private
   */
  showNextParam_: function (this: ParamsMutatorBlock): void {
    const blockData = getBlockData(this.data);
    if (
      blockData &&
      blockData.optional_params &&
      blockData.optional_params.length > 0 &&
      this.paramCount_ < blockData.optional_params.length
    ) {
      const curParam = blockData.optional_params[this.paramCount_];
      const paramIndex = this.paramCount_;

      // Check if field already exists to prevent duplicates
      const optionalParamsInput = this.getInput("OPTIONAL_PARAMS");
      if (
        optionalParamsInput &&
        optionalParamsInput.fieldRow.find(
          (field) => field.name === curParam.name
        )
      ) {
        // Field already exists, don't add it again
        return;
      }

      if (this.paramCount_ > 0) {
        if (!this.getInput("END_ROW_" + this.paramCount_)) {
          this.appendEndRowInput("END_ROW_" + this.paramCount_);
        }
      }

      const optionalParamLabel =
        this.paramCount_ > 0 ? ", " + curParam.name : curParam.name;

      const inputName = "PARAM_" + curParam.name;

      // Check if this param should be shown as an input
      const shouldBeInput =
        this.paramInputs_ && this.paramInputs_.includes(paramIndex);

      if (shouldBeInput) {
        // Create as value input
        this.appendValueInput(inputName)
          .setCheck(null)
          .appendField(
            new Blockly.FieldLabel(optionalParamLabel + "="),
            "label_" + curParam.name
          );
      } else {
        // Create as field based on type
        if (curParam.type === "field_variable") {
          this.appendDummyInput(inputName)
            .appendField(
              new Blockly.FieldLabel(optionalParamLabel + "="),
              "label_" + curParam.name
            )
            .appendField(
              new Blockly.FieldVariable(curParam.name),
              curParam.name
            );
        } else if (curParam.type === "field_dropdown") {
          this.appendDummyInput(inputName)
            .appendField(
              new Blockly.FieldLabel(optionalParamLabel + "="),
              "label_" + curParam.name
            )
            .appendField(
              new Blockly.FieldDropdown(
                curParam.options || [["option1", "OPTION1"]]
              ),
              curParam.name
            );
        } else if (curParam.type === "field_input") {
          this.appendDummyInput(inputName)
            .appendField(
              new Blockly.FieldLabel(optionalParamLabel + "="),
              "label_" + curParam.name
            )
            .appendField(
              new Blockly.FieldTextInput(curParam.text || ""),
              curParam.name
            );
        } else if (curParam.type === "field_number") {
          this.appendDummyInput(inputName)
            .appendField(
              new Blockly.FieldLabel(optionalParamLabel + "="),
              "label_" + curParam.name
            )
            .appendField(
              new Blockly.FieldNumber(curParam.value || 0),
              curParam.name
            );
        } else if (curParam.type === "field_checkbox") {
          this.appendDummyInput(inputName)
            .appendField(
              new Blockly.FieldLabel(optionalParamLabel + "="),
              "label_" + curParam.name
            )
            .appendField(
              new Blockly.FieldCheckbox(curParam.checked || false),
              curParam.name
            );
        }
      }

      // Add the switch field for toggling between field and input
      const switchField = createFieldInputSwitchField(paramIndex);
      switchField.setOnClickHandler(() => {
        this.toggleFieldInput_(paramIndex);
      });
/*      
      this.getInput(inputName)?.appendField(
        switchField,
        "switch_" + curParam.name
      );
*/
      this.removeInput("RIGHT_PAREN");

      this.appendDummyInput("RIGHT_PAREN").appendField(
        new Blockly.FieldLabel(")")
      );

      this.paramCount_++;
    }
  },

  /**
   * Callback for the remove parameter image.
   * Removes the last value input or the last field and dummy input based on the current element of params1.
   * Decrements the parameter count.
   * @this {ParamMutatorBlock}
   * @private
   */
  hideLastParam_: function (this: ParamsMutatorBlock): void {
    const blockData = getBlockData(this.data);
    if (
      blockData &&
      blockData.optional_params &&
      blockData.optional_params.length > 0 &&
      this.paramCount_ > 0
    ) {
      const paramIndex = this.paramCount_ - 1;
      const curParam = blockData.optional_params[paramIndex];

      // Remove from paramInputs_ if it was switched to input
      if (this.paramInputs_ && this.paramInputs_.includes(paramIndex)) {
        this.paramInputs_ = this.paramInputs_.filter((i) => i !== paramIndex);
      }

      if (curParam.type === "field_variable") {
        this.removeInput(curParam.name);
      } else {
        this.removeInput("PARAM_" + curParam.name);
      }

      if (this.paramCount_ > 0) {
        if (this.getInput("END_ROW_" + this.paramCount_)) {
          this.removeInput("END_ROW_" + this.paramCount_);
        }
      }
    }

    this.paramCount_--;
  },

  /**
   * Makes it so the remove parameter button is visible iff there is an input available to remove.
   * Also manages visibility of field input switch buttons.
   * @this {ParamMutatorBlock}
   * @private
   */
  updateShowNextHideLast_: function (this: ParamsMutatorBlock): void {
    const hideLastParamField = this.getField("HIDE_LAST_PARAM");
    const showNextParamField = this.getField("SHOW_NEXT_PARAM");
    const blockData = getBlockData(this.data);

    // Update hide last param button
    if (
      !hideLastParamField &&
      blockData &&
      blockData.optional_params &&
      blockData.optional_params.length > 0 &&
      this.paramCount_ > 0
    ) {
      this.getInput("OPTIONAL_PARAMS")?.insertFieldAt(
        1,
        createHideLastParamField(),
        "HIDE_LAST_PARAM"
      );
    } else if (hideLastParamField && this.paramCount_ == 0) {
      this.getInput("OPTIONAL_PARAMS")?.removeField("HIDE_LAST_PARAM");
    }

    // Hide show next param button if all parameters are shown
    if (
      showNextParamField &&
      blockData &&
      blockData.optional_params &&
      this.paramCount_ >= blockData.optional_params.length
    ) {
      this.getInput("OPTIONAL_PARAMS")?.removeField("SHOW_NEXT_PARAM");
    } else if (
      !showNextParamField &&
      blockData &&
      blockData.optional_params &&
      this.paramCount_ < blockData.optional_params.length
    ) {
      // Re-add show next param button if there are more params to show
      this.getInput("OPTIONAL_PARAMS")?.insertFieldAt(
        0,
        createShowNextParamField(),
        "SHOW_NEXT_PARAM"
      );
    }

    // Update field input switch visibility - hide when no optional params are shown
    if (blockData && blockData.optional_params) {
      if (this.paramCount_ === 0) {
        // Hide all switch fields when no optional params are shown
        for (let i = 0; i < blockData.optional_params.length; i++) {
          const switchField = this.getField(
            "switch_" + blockData.optional_params[i].name
          );
          if (switchField) {
            switchField.setVisible(false);
          }
        }
      } else {
        // Show switch fields for visible optional params
        for (let i = 0; i < this.paramCount_; i++) {
          const switchField = this.getField(
            "switch_" + blockData.optional_params[i].name
          );
          if (switchField) {
            switchField.setVisible(true);
          }
        }
      }
    }
  },

  /**
   * Switches between different display name formats based on importAlias
   * @this {ParamsMutatorBlock}
   */
  switchDisplayName_: function (this: ParamsMutatorBlock): void {
    let blockData = getBlockData(this.data);
    if (!blockData) {
      return;
    }

    // If import_alias is not in the instance data, get it from the static block definition
    if (!blockData.import_alias && !blockData.importAlias) {
      if (Blockly.Blocks[this.type] && Blockly.Blocks[this.type].data) {
        // Merge the static data with instance data
        blockData = { ...Blockly.Blocks[this.type].data, ...blockData };
        // Update this.data to include the import_alias
        this.data = blockData;
      }
    }

    // Get formats from importAlias field
    const formats = getImportFormats(blockData);

    if (formats.length <= 1) {
      return; // No switching needed
    }

    // Initialize index if needed
    if (
      this.currentImportFormat_ === undefined ||
      this.currentImportFormat_ === null
    ) {
      // Find current format based on display name
      if (this.displayName_) {
        const foundIndex = formats.findIndex(
          (f) => f.displayName === this.displayName_
        );
        this.currentImportFormat_ = foundIndex !== -1 ? foundIndex : 0;
      } else {
        this.currentImportFormat_ = 0;
      }
    }

    // Increment to next format (wraps to 0 when reaching length)
    this.currentImportFormat_ =
      (this.currentImportFormat_ + 1) % formats.length;
    const newFormat = formats[this.currentImportFormat_];

    // Update display name
    this.displayName_ = newFormat.displayName;
    const displayField = this.getField("DISPLAY_NAME");
    if (displayField) {
      displayField.setValue(this.displayName_);
    }

    // Update py_import in block data for code generation
    if (this.data && typeof this.data === "object") {
      (this.data as any).py_import = newFormat.pyImport;
    }
  },

  /**
   * Checks if the block has a '*' parameter.
   * @this {ParamsMutatorBlock}
   * @returns {boolean} True if block has a star parameter
   */
  hasStarParam_: function (this: ParamsMutatorBlock): boolean {
    const blockData = getBlockData(this.data);
    if (!blockData || !blockData.params) {
      return false;
    }
    return blockData.params.includes("*");
  },

  /**
   * Callback for the add flex parameter button. Adds a value input for '*' params.
   * @this {ParamsMutatorBlock}
   */
  showNextFlexParam: function (this: ParamsMutatorBlock): void {
    this.showNextFlexParam_();
    this.updateFlexParamButtons_();
  },

  /**
   * Callback for the remove flex parameter button. Removes the last flex param input.
   * @this {ParamsMutatorBlock}
   */
  hideLastFlexParam: function (this: ParamsMutatorBlock): void {
    if (this.flexParamCount_ === 0) {
      return;
    }
    this.hideLastFlexParam_();
    this.updateFlexParamButtons_();
  },

  /**
   * Adds a new flex parameter value input.
   * @this {ParamsMutatorBlock}
   * @private
   */
  showNextFlexParam_: function (this: ParamsMutatorBlock): void {
    const flexParamName = "PARAM_FLEX_" + this.flexParamCount_;
    const flexParamLabel = this.flexParamCount_ > 0 ? ", " : "";

    // Check if the input already exists (e.g., from Python converter)
    if (!this.getInput(flexParamName)) {
      // Add new flex param input before RIGHT_PAREN
      this.appendValueInput(flexParamName)
        .setCheck(null);
/*        
        .appendField(new Blockly.FieldLabel(flexParamLabel));
*/
      // Add END_ROW after every 3 flex params (but not after the first one)
      if (this.flexParamCount_ > 0 && (this.flexParamCount_ + 1) % 3 === 0) {
        const endRowName = "END_ROW_FLEX_" + (this.flexParamCount_ + 1);
        if (!this.getInput(endRowName)) {
          this.appendEndRowInput(endRowName);
        }
      }

      // Move RIGHT_PAREN to the end
      if (this.getInput("RIGHT_PAREN")) {
        this.removeInput("RIGHT_PAREN");
        this.appendDummyInput("RIGHT_PAREN").appendField(
          new Blockly.FieldLabel(")")
        );
      }
    }

    this.flexParamCount_++;
  },

  /**
   * Removes the last flex parameter value input.
   * @this {ParamsMutatorBlock}
   * @private
   */
  hideLastFlexParam_: function (this: ParamsMutatorBlock): void {
    if (this.flexParamCount_ > 0) {
      this.flexParamCount_--;
      const flexParamName = "PARAM_FLEX_" + this.flexParamCount_;

      // Dispose of any connected block
      const input = this.getInput(flexParamName);
      if (input && input.connection && input.connection.targetBlock()) {
        input.connection.targetBlock()?.dispose(false);
      }

      // Remove the input
      this.removeInput(flexParamName);

      // Remove END_ROW if it exists after this flex param
      if (this.flexParamCount_ > 0 && (this.flexParamCount_ + 1) % 3 === 0) {
        const endRowName = "END_ROW_FLEX_" + (this.flexParamCount_ + 1);
        if (this.getInput(endRowName)) {
          this.removeInput(endRowName);
        }
      }
    }
  },

  /**
   * Updates visibility of flex parameter add/remove buttons.
   * @this {ParamsMutatorBlock}
   * @private
   */
  updateFlexParamButtons_: function (this: ParamsMutatorBlock): void {
    if (!this.hasStarParam_()) {
      // Remove flex param buttons if no star param
      if (this.getField("SHOW_NEXT_FLEX_PARAM")) {
        this.getInput("FLEX_PARAMS")?.removeField("SHOW_NEXT_FLEX_PARAM");
      }
      if (this.getField("HIDE_LAST_FLEX_PARAM")) {
        this.getInput("FLEX_PARAMS")?.removeField("HIDE_LAST_FLEX_PARAM");
      }
      if (this.getInput("FLEX_PARAMS")) {
        this.removeInput("FLEX_PARAMS");
      }
      return;
    }

    // Find the star param position
    const blockData = getBlockData(this.data);
    if (!blockData || !blockData.params) return;

    const starIndex = blockData.params.indexOf("*");
    if (starIndex === -1) return;

    // Create FLEX_PARAMS input if it doesn't exist
    if (!this.getInput("FLEX_PARAMS")) {
      // Create dummy input for flex param buttons
      this.appendDummyInput("FLEX_PARAMS");

      // Move it to the right position (before RIGHT_PAREN)
      this.moveInputBefore("FLEX_PARAMS", "RIGHT_PAREN");
    }

    const flexParamsInput = this.getInput("FLEX_PARAMS");
    if (!flexParamsInput) return;
/*
    // Add show next flex param button
    if (!this.getField("SHOW_NEXT_FLEX_PARAM")) {
      const showNextFlexField = createShowNextFlexParamField();
      flexParamsInput.insertFieldAt(
        0,
        showNextFlexField,
        "SHOW_NEXT_FLEX_PARAM"
      );
    }

    // Add hide last flex param button if there are flex params
    if (this.flexParamCount_ > 0 && !this.getField("HIDE_LAST_FLEX_PARAM")) {
      const hideLastFlexField = createHideLastFlexParamField();
      flexParamsInput.insertFieldAt(
        1,
        hideLastFlexField,
        "HIDE_LAST_FLEX_PARAM"
      );
    } else if (
      this.flexParamCount_ === 0 &&
      this.getField("HIDE_LAST_FLEX_PARAM")
    ) {
      flexParamsInput.removeField("HIDE_LAST_FLEX_PARAM");
    }
*/
  },

  /**
   * Toggles the isSuperClass checkbox for class blocks.
   * When checked, hides all parameters and parentheses.
   * @this {ParamsMutatorBlock}
   */
  toggleSuperClass_: function (this: ParamsMutatorBlock): void {
    if (this.isSuperClass_ === undefined) {
      this.isSuperClass_ = false;
    }

    let blockData = getBlockData(this.data);
    if (!blockData) return;

    if (Blockly.Blocks[this.type] && Blockly.Blocks[this.type].data) {
      // Merge the static data with instance data
      blockData = { ...Blockly.Blocks[this.type].data, ...blockData };
      // Update this.data to include the import_alias
      this.data = blockData;
    }

    this.isSuperClass_ = !this.isSuperClass_;

    if (this.isSuperClass_ && blockData && blockData.item_type === "class") {
      if (!this.removeParams_) {
        this.removeParams_ = modulesCallParamsMutator.removeParams_;
      }
      this.removeParams_.call(this);
    } else {
      this.paramCount_ = 0;
      this.paramInputs_ = [];
      this.updateShape_(0);

      if (!this.configParams_) {
        this.configParams_ = modulesCallParamsMutator.configParams_;
      }
      this.configParams_.call(this);
    }
  },

  removeParams_: function (this: ParamsMutatorBlock): void {
    const blockData = getBlockData(this.data);
    if (!blockData) return;

    if (this.getInput("LEFT_PAREN")) {
      this.getInput("LEFT_PAREN")?.removeField("LEFT_PAREN_LABEL");
    }

    // Remove all required parameters
    if (blockData.params) {
      for (
        let paramIndex = 0;
        paramIndex < blockData.params.length;
        paramIndex++
      ) {
        const param = blockData.params[paramIndex];
        // Remove end row inputs
        if (paramIndex > 0) {
          if (this.getInput("END_ROW_" + paramIndex)) {
            this.removeInput("END_ROW_" + paramIndex);
          }
        }
        // Remove parameter label inputs
        if (param != "*") {
          if (this.getInput("PARAM_" + param)) {
            this.getInput("PARAM_" + param)
              ?.connection?.targetBlock()
              ?.dispose(false);
            this.removeInput("PARAM_" + param);
          }
        }
        // Remove parameter value inputs
        if (this.getInput(param)) {
          this.getInput(param)?.connection?.targetBlock()?.dispose(false);
          this.removeInput(param);
        }
      }
    }

    // Remove flex parameters and their END_ROW inputs
    if (this.flexParamCount_ > 0) {
      for (let i = 0; i < this.flexParamCount_; i++) {
        const flexParamName = "PARAM_FLEX_" + i;
        if (this.getInput(flexParamName)) {
          this.getInput(flexParamName)
            ?.connection?.targetBlock()
            ?.dispose(false);
          this.removeInput(flexParamName);
        }

        // Remove END_ROW_FLEX inputs
        if (i > 0 && (i + 1) % 3 === 0) {
          const endRowName = "END_ROW_FLEX_" + (i + 1);
          if (this.getInput(endRowName)) {
            this.removeInput(endRowName);
          }
        }
      }
      this.flexParamCount_ = 0;
    }

    // Remove flex params buttons input
    if (this.getInput("FLEX_PARAMS")) {
      this.removeInput("FLEX_PARAMS");
    }

    // Remove optional parameters section
    if (this.getInput("OPTIONAL_PARAMS")) {
      this.removeInput("OPTIONAL_PARAMS");
    }

    // Remove all optional parameter inputs
    if (blockData.optional_params) {
      let paramIndex = 0;
      for (const param of blockData.optional_params) {
        if (paramIndex > 0) {
          if (this.getInput("END_ROW_" + paramIndex)) {
            this.removeInput("END_ROW_" + paramIndex);
          }
        }

        if (this.getInput("PARAM_" + param.name)) {
          this.removeInput("PARAM_" + param.name);
        }
        paramIndex++;
      }
    }

    if (this.getInput("RIGHT_PAREN")) {
      this.removeInput("RIGHT_PAREN");
    }
  },

  createFlexParams_: function (this: ParamsMutatorBlock): void {
    // Simply create flex param inputs based on flexParamCount
    // No special handling for tuples_get or '*' input
    const tempCount = this.flexParamCount_;
    this.flexParamCount_ = 0; // Reset to recreate from 0
    for (let i = 0; i < tempCount; i++) {
      this.showNextFlexParam_();
    }
    this.updateFlexParamButtons_();
  },

  configParams_: function (this: ParamsMutatorBlock): void {
    const blockData = getBlockData(this.data);
    if (!blockData) return;

    this.getInput("LEFT_PAREN")?.appendField(
      new Blockly.FieldLabel("("),
      "LEFT_PAREN_LABEL"
    );

    if (blockData && blockData.params && blockData.params.length > 0) {
      let paramIndex = 0;
      for (const param of blockData.params) {
        if (paramIndex > 0 && paramIndex % 3 === 0) {
          this.appendEndRowInput("END_ROW_" + paramIndex);
        }
        if (param != "*") {
          const paramInput = this.appendDummyInput("PARAM_" + param);
          if (paramIndex > 0) {
            paramInput.appendField(",");
          }
          // Create value input only for non-star params
          this.appendValueInput(param).setCheck(null);
        }
        // Note: '*' param value inputs are created by flex param logic when flexParamCount > 0
        paramIndex++;
      }
    }

    if (
      blockData &&
      blockData.optional_params &&
      blockData.optional_params.length > 0
    ) {
      this.appendDummyInput("OPTIONAL_PARAMS").appendField(
        createShowNextParamField(),
        "SHOW_NEXT_PARAM"
      );
    }

    this.appendDummyInput("RIGHT_PAREN").appendField(
      new Blockly.FieldLabel(")")
    );

    // Update flex param buttons after configuring params
    this.updateFlexParamButtons_();

    // Now that inputs are created, create flex params if needed
    if (this.flexParamCount_ > 0 && this.hasStarParam_()) {
      if (!this.createFlexParams_) {
        this.createFlexParams_ = modulesCallParamsMutator.createFlexParams_;
      }
      if (this.createFlexParams_) {
        this.createFlexParams_();
      }
    }
  },
};

/**
 * Helper function that returns the params1 array from the block data.
 */
const getBlockData = (data: any): any => {
  // Check if data is defined and can be parsed as a JSON object
  if (!data) {
    return null;
  } else {
    try {
      if (typeof data == "string") {
        return JSON.parse(data) as any;
      } else {
        return data || null;
      }
    } catch (e) {
      return null;
    }
  }
};

/**
 * Gets import formats from the importAlias field of block data
 */
function getImportFormats(
  blockData: any
): { displayName: string; pyImport: string }[] {
  if (!blockData) {
    return [];
  }

  // Check for importAlias field (could be importAlias or import_alias)
  const importAlias = blockData.importAlias || blockData.import_alias;

  // If no importAlias or it's empty, return empty array
  if (!importAlias || !Array.isArray(importAlias) || importAlias.length === 0) {
    return [];
  }

  // Convert importAlias array to format expected by the rest of the code
  return importAlias.map((alias: { name: string; py_import: string }) => ({
    displayName: alias.name,
    pyImport: alias.py_import,
  }));
}

/**
 * Helper function that initializes the block with the show next parameter field.
 * @this {ParamMutatorBlock}
 */
export const modulesCallParamsMutatorHelper = function (
  this: ParamsMutatorBlock
): void {
  // Initialize paramInputs_ if not already set
  if (!this.paramInputs_) {
    this.paramInputs_ = [];
  }

  // Initialize flexParamCount_ if not already set
  if (!this.flexParamCount_) {
    this.flexParamCount_ = 0;
  }

  // Check if this.data exists
  if (this.data) {
    try {
      // Check if params1 exists and is not empty
      let blockData = getBlockData(this.data);

      // If import_alias is not in the instance data, get it from the static block definition
      if (Blockly.Blocks[this.type] && Blockly.Blocks[this.type].data) {
        // Merge the static data with instance data
        blockData = { ...Blockly.Blocks[this.type].data, ...blockData };
        // Update this.data to include the import_alias
        this.data = blockData;
      }

      const leftParen = this.appendDummyInput("LEFT_PAREN");

      // Check if multiple import formats are available from importAlias
      const formats = getImportFormats(blockData);
      if (formats.length > 1) {
        // Add switch field for display name
        const switchField = createDisplayNameSwitchField();

        // Ensure switchDisplayName_ is bound to this block
        if (!this.switchDisplayName_) {
          this.switchDisplayName_ = modulesCallParamsMutator.switchDisplayName_;
        }

        switchField.setOnClickHandler(() => {
          // Call switchDisplayName_ with proper context
          if (this.switchDisplayName_) {
            this.switchDisplayName_.call(this);
          }
        });
/*        
        leftParen.appendField(switchField, "SWITCH_DISPLAY_NAME");
*/        
      }

      // Initialize display name and find current format index
      if (!this.displayName_) {
        // Use the block's current name as initial display name
        this.displayName_ = blockData.name;
      }

      // Always initialize currentImportFormat_ based on current display name
      if (formats.length > 0) {
        const foundIndex = formats.findIndex(
          (f) => f.displayName === this.displayName_
        );
        if (foundIndex !== -1) {
          this.currentImportFormat_ = foundIndex;
        } else {
          // If current display name not found in formats, default to 0
          this.currentImportFormat_ = 0;
          // Update display name to match first format if available
          if (!this.displayName_ && formats.length > 0) {
            this.displayName_ = formats[0].displayName;
          }
        }
      }

      leftParen.appendField(
        new Blockly.FieldLabelSerializable(this.displayName_),
        "DISPLAY_NAME"
      );

      // Add isSuperClass checkbox for class blocks
      if (blockData && blockData.item_type === "class") {
        // Initialize isSuperClass_ if not set
        if (this.isSuperClass_ === undefined) {
          this.isSuperClass_ = false;
        }

        // Ensure toggleSuperClass_ is bound to this block
        if (!this.toggleSuperClass_) {
          this.toggleSuperClass_ = modulesCallParamsMutator.toggleSuperClass_;
        }

        const superClassField = createSuperClassSwitchField();

        superClassField.setOnClickHandler(() => {
          // Call toggleSuperClass_ with proper context
          if (this.toggleSuperClass_) {
            this.toggleSuperClass_.call(this);
          }
        });
/*
        leftParen.appendField(superClassField, "IS_SUPER_CLASS");
*/        
      }

      if (
        !(this.isSuperClass_ && blockData && blockData.item_type === "class")
      ) {
        if (!this.configParams_) {
          this.configParams_ = modulesCallParamsMutator.configParams_;
        }
        this.configParams_.call(this);
      } else {
        if (!this.removeParams_) {
          this.removeParams_ = modulesCallParamsMutator.removeParams_;
        }
        this.removeParams_.call(this);
      }

      // Bind flex param methods if needed
      if (!this.hasStarParam_) {
        this.hasStarParam_ = modulesCallParamsMutator.hasStarParam_;
      }
      if (!this.showNextFlexParam_) {
        this.showNextFlexParam_ = modulesCallParamsMutator.showNextFlexParam_;
      }
      if (!this.hideLastFlexParam_) {
        this.hideLastFlexParam_ = modulesCallParamsMutator.hideLastFlexParam_;
      }
      if (!this.updateFlexParamButtons_) {
        this.updateFlexParamButtons_ =
          modulesCallParamsMutator.updateFlexParamButtons_;
      }
      if (!this.createFlexParams_) {
        this.createFlexParams_ = modulesCallParamsMutator.createFlexParams_;
      }
    } catch (e) {
      // If parsing fails, do nothing
    }
  }
};

/**
 * Registers the parameter mutator.
 */
export function registerModulesCallParamsMutator(): void {
  Blockly.Extensions.registerMutator(
    "modules_call_params_mutator",
    modulesCallParamsMutator,
    modulesCallParamsMutatorHelper
  );
}
