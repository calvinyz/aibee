/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Fields for adding and removing list item indices.
 */

import * as Blockly from "blockly/core";
import { getExtraBlockState } from "../utils";

/**
 * Creates a field for adding a list item index.
 * @param args Untyped args passed to block.addListItemIndex when the field is clicked.
 * @returns The created field.
 */
export function createAddListItemIndexField(args?: any): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%234CAF50' stroke='%23388E3C' stroke-width='1'/%3E\
    %3Ctext x='10' y='13.5' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E[+]%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Add list item index",
    onClickAddListItemIndex_
  );
  field.setTooltip("Add another index dimension");
  (field as any).args_ = args;
  return field;
}

/**
 * Creates a field for removing a list item index.
 * @param args Untyped args passed to block.removeListItemIndex when the field is clicked.
 * @returns The created field.
 */
export function createRemoveListItemIndexField(args?: any): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%23FF9800' stroke='%23F57C00' stroke-width='1'/%3E\
    %3Ctext x='10' y='13.5' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E[-]%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Remove list item index",
    onClickRemoveListItemIndex_
  );
  field.setTooltip("Remove last index dimension");
  (field as any).args_ = args;
  return field;
}

/**
 * Calls block.addListItemIndex(args) when the add list item index field is clicked.
 * @param addListItemIndexField The field being clicked.
 */
function onClickAddListItemIndex_(
  addListItemIndexField: Blockly.FieldImage
): void {
  const block = addListItemIndexField.getSourceBlock() as any;

  if (!block || block.isInFlyout) {
    return;
  }

  Blockly.Events.setGroup(true);
  const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  (block as any).addListItemIndex(
    (addListItemIndexField as any).args_
  );
  const newExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  if (oldExtraState !== newExtraState) {
    Blockly.Events.fire(
      new Blockly.Events.BlockChange(
        block,
        "mutation",
        null,
        oldExtraState,
        newExtraState
      )
    );
  }
  Blockly.Events.setGroup(false);
}

/**
 * Calls block.removeListItemIndex(args) when the remove list item index field is clicked.
 * @param removeListItemIndexField The field being clicked.
 */
function onClickRemoveListItemIndex_(
  removeListItemIndexField: Blockly.FieldImage
): void {
  const block = removeListItemIndexField.getSourceBlock() as any;

  if (!block || block.isInFlyout) {
    return;
  }

  Blockly.Events.setGroup(true);
  const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  (block as any).removeListItemIndex(
    (removeListItemIndexField as any).args_
  );
  const newExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  if (oldExtraState !== newExtraState) {
    Blockly.Events.fire(
      new Blockly.Events.BlockChange(
        block,
        "mutation",
        null,
        oldExtraState,
        newExtraState
      )
    );
  }
  Blockly.Events.setGroup(false);
}