/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Field functions for adding and removing dict items.
 */

import * as Blockly from "blockly/core";

/**
 * Creates a field for adding dict items.
 * @returns A field image that acts as a button to add a dict item.
 */
export function createAddDictItemField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%234285F4' stroke='%231A73E8' stroke-width='1'/%3E\
    %3Cpath d='M10 6 L10 14 M6 10 L14 10' stroke='white' stroke-width='2' stroke-linecap='round'/%3E\
    %3C/svg%3E",
    20,
    20,
    "Add dict item"
  );

  field.setOnClickHandler(function (this: Blockly.FieldImage) {
    const block = this.getSourceBlock();
    if (block && (block as any).addDictItem) {
      (block as any).addDictItem();
    }
  });

  return field;
}

/**
 * Creates a field for removing dict items.
 * @returns A field image that acts as a button to remove a dict item.
 */
export function createRemoveDictItemField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%23DB4437' stroke='%23B71C1C' stroke-width='1'/%3E\
    %3Cpath d='M6 10 L14 10' stroke='white' stroke-width='2' stroke-linecap='round'/%3E\
    %3C/svg%3E",
    20,
    20,
    "Remove dict item"
  );

  field.setOnClickHandler(function (this: Blockly.FieldImage) {
    const block = this.getSourceBlock();
    if (block && (block as any).removeDictItem) {
      (block as any).removeDictItem();
    }
  });

  return field;
}
