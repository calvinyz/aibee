/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Field for hiding the last optional parameter.
 */

import * as Blockly from "blockly/core";
import { getExtraBlockState } from "../utils";

/**
 * Creates a field for hiding the last optional parameter.
 * @returns The created field.
 */
export function createHideLastOptionalParamField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%23757575' stroke='%23616161' stroke-width='1'/%3E\
    %3Cpath d='M6 5 Q4 10 6 15 M14 5 Q16 10 14 15' stroke='white' stroke-width='2' fill='none' stroke-dasharray='1.5,3' stroke-linecap='round'/%3E\
    %3Cpath d='M7 10 L13 10' stroke='white' stroke-width='2.5' fill='none'/%3E\
    %3C/svg%3E",
    20,
    20,
    undefined,
    onClickHideLastOptionalParam_
  );
  field.setTooltip("Remove last optional parameter");
  return field;
}

/**
 * Creates a field for showing the next optional parameter.
 * @returns The created field.
 */
export function createShowNextOptionalParamField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%2300BCD4' stroke='%230097A7' stroke-width='1'/%3E\
    %3Cpath d='M6 5 Q4 10 6 15 M14 5 Q16 10 14 15' stroke='white' stroke-width='2' fill='none' stroke-dasharray='1.5,3' stroke-linecap='round'/%3E\
    %3Cpath d='M7 10 L13 10 M10 7 L10 13' stroke='white' stroke-width='2.5' fill='none'/%3E\
    %3C/svg%3E",
    20,
    20,
    undefined,
    onClickShowNextOptionalParam_
  );
  field.setTooltip("Add optional parameter with default value");
  return field;
}

/**
 * Calls block.hideLastOptionalParam(args) when the hide last parameter field is clicked.
 * @param hideLastOptionalParamField The field being clicked.
 */
function onClickHideLastOptionalParam_(hideLastOptionalParamField: Blockly.FieldImage): void {
  const block = hideLastOptionalParamField.getSourceBlock() as any;

  if (!block || block.isInFlyout) {
    return;
  }

  Blockly.Events.setGroup(true);
  const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  (block as any).hideLastOptionalParam(
    (hideLastOptionalParamField as any).args_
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
 * Calls block.showNextOptionalParam(args) when the show next optional parameter field is clicked.
 * @param showNextOptionalParamField The field being clicked.
 */
function onClickShowNextOptionalParam_(showNextOptionalParamField: Blockly.FieldImage): void {
  const block = showNextOptionalParamField.getSourceBlock() as any;

  if (!block || block.isInFlyout) {
    return;
  }

  Blockly.Events.setGroup(true);
  const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  (block as any).showNextOptionalParam(
    (showNextOptionalParamField as any).args_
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