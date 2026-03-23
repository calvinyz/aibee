/**
 * @license
 * Copyright 2024 AIBEE
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from "blockly/core";

/**
 * Mixin for definition blocks that automatically renames related blocks
 * when the definition name changes
 */
export const defRenameMixin = {
  /**
   * Handle field value changes
   */
  onchange: function (
    this: Blockly.Block & {
      nameFieldName_?: string;
      getRelatedBlockTypes_?: () => string[];
    },
    event: Blockly.Events.Abstract
  ) {
    if (
      !this.workspace ||
      (this.workspace as Blockly.WorkspaceSvg).isDragging()
    ) {
      return;
    }

    // Check if this is a field change event for our name field
    if (
      event.type === Blockly.Events.BLOCK_FIELD_INTERMEDIATE_CHANGE ||
      event.type === Blockly.Events.BLOCK_CHANGE
    ) {
      const blockEvent = event as Blockly.Events.BlockChange;

      if (
        blockEvent.blockId === this.id &&
        blockEvent.name === this.nameFieldName_
      ) {
        const newName = this.getFieldValue(this.nameFieldName_ || "");
        const oldName = blockEvent.oldValue;

        if (newName !== oldName && oldName) {
          // Update all related blocks
          (this as any).updateRelatedBlocks_(oldName, newName);
        }
      }
    }
  },

  /**
   * Update all blocks that reference this definition
   */
  updateRelatedBlocks_: function (
    this: Blockly.Block & {
      nameFieldName_?: string;
      getRelatedBlockTypes_?: () => string[];
    },
    oldName: string,
    newName: string
  ) {
    const workspace = this.workspace;
    const relatedTypes = this.getRelatedBlockTypes_
      ? this.getRelatedBlockTypes_()
      : [];

    // Find all blocks that might reference this definition
    const blocks = workspace.getAllBlocks(false);

    blocks.forEach((block: Blockly.Block) => {
      if (relatedTypes.includes(block.type)) {
        const currentName = block.getFieldValue(this.nameFieldName_ || "");

        // Update if the name matches the old name
        if (currentName === oldName) {
          block.setFieldValue(newName, this.nameFieldName_ || "");
        }
      }
    });
  },
};

/**
 * Register the def_rename extension for classes
 */
Blockly.Extensions.registerMixin("def_rename_class", {
  ...defRenameMixin,
  nameFieldName_: "CLASS_NAME",

  getRelatedBlockTypes_: function () {
    return ["classes_object"];
  },
});

/**
 * Register the def_rename extension for functions
 */
Blockly.Extensions.registerMixin("def_rename_function", {
  ...defRenameMixin,
  nameFieldName_: "NAME",

  getRelatedBlockTypes_: function () {
    return ["functions_callnoreturn", "functions_callreturn"];
  },
});
