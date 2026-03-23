/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview A field for an add parameter button used for mutation.
 */

import * as Blockly from "blockly/core";
import { getExtraBlockState } from "../utils";

/**
 * Creates a hide last paramet  er image field used for mutation.
 * @param args Untyped args passed to block.hideLastParam when the field is clicked.
 * @returns The hide last parameter field.
 */
export function createShowNextParamField(args?: any): Blockly.FieldImage {
  const hideLastParam = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E\
    %3Crect x='1' y='1' width='14' height='14' rx='2' fill='%232196F3' stroke='%231976D2' stroke-width='1'/%3E\
    %3Cpath d='M4 8 L12 8 M8 4 L8 12' stroke='white' stroke-width='2.5' fill='none' stroke-linecap='round'/%3E\
    %3C/svg%3E",
    16,
    16,
    "Show next parameter",
    onClickShowNextParam_
  );
  /**
   * Untyped args passed to block.hideCurrentParam when the field is clicked.
   */
  (hideLastParam as any).args_ = args;
  return hideLastParam;
}

/**
 * Creates an show next parameter image field used for mutation.
 * @param args Untyped args passed to block.displayNextParam when the field is clicked.
 * @returns The show next parameter field.
 */
export function createHideLastParamField(args?: any): Blockly.FieldImage {
  const showNextParam = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E\
    %3Crect x='1' y='1' width='14' height='14' rx='2' fill='%23795548' stroke='%235D4037' stroke-width='1'/%3E\
    %3Cpath d='M4 8 L12 8' stroke='white' stroke-width='2.5' fill='none' stroke-linecap='round'/%3E\
    %3C/svg%3E",
    16,
    16,
    "Hide last parameter",
    onClickHideLastParam_
  );
  /**
   * Untyped args passed to block.addParam when the field is clicked.
   */
  (showNextParam as any).args_ = args;
  return showNextParam;
}

/**
 * Calls block.hideLastParam(args) when the hide last parameter field is clicked.
 * @param hideLastParamField The field being clicked.
 */
function onClickHideLastParam_(hideLastParamField: Blockly.FieldImage): void {
  const block = hideLastParamField.getSourceBlock();

  if (!block || block.isInFlyout) {
    return;
  }

  Blockly.Events.setGroup(true);
  const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  (block as any).hideLastParam((hideLastParamField as any).args_);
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
 * Calls block.displayNextParam(args) when the show next parameter field is clicked.
 * @param showNextParamField The field being clicked.
 */
function onClickShowNextParam_(showNextParamField: Blockly.FieldImage): void {
  const block = showNextParamField.getSourceBlock();

  if (!block || block.isInFlyout) {
    return;
  }

  Blockly.Events.setGroup(true);
  const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  (block as any).showNextParam((showNextParamField as any).args_);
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
