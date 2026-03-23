/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Field for hiding the last required parameter.
 */

import * as Blockly from "blockly/core";
import { getExtraBlockState } from "../utils";

/**
 * Creates a field for hiding the last required parameter.
 * @returns The created field.
 */
export function createHideLastRequiredParamField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%235C6BC0' stroke='%23495192' stroke-width='1'/%3E\
    %3Ctext x='10' y='13' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E(-)%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Hide last required parameter",
    onClickHideLastRequiredParam_
  );
  field.setTooltip("Remove last required parameter");
  return field;
}

/**
 * Creates a field for showing the next required parameter.
 * @returns The created field.
 */
export function createShowNextRequiredParamField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%23795548' stroke='%235D4037' stroke-width='1'/%3E\
    %3Ctext x='10' y='13' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E(+)%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Show next required parameter",
    onClickShowNextRequiredParam_
  );
  field.setTooltip("Add required parameter");
  return field;
}

/**
 * Calls block.showNextRequiredParam(args) when the show next required parameter field is clicked.
 * @param showNextRequiredParamField The field being clicked.
 */
function onClickShowNextRequiredParam_(
  showNextRequiredParamField: Blockly.FieldImage
): void {
  const block = showNextRequiredParamField.getSourceBlock() as any;

  if (!block || block.isInFlyout) {
    return;
  }

  Blockly.Events.setGroup(true);
  const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  (block as any).showNextRequiredParam(
    (showNextRequiredParamField as any).args_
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

  Blockly.Events.setGroup(true);
}

/**
 * Calls block.hideLastRequiredParam(args) when the hide last required parameter field is clicked.
 * @param hideLastRequiredParamField The field being clicked.
 */
function onClickHideLastRequiredParam_(
  hideLastRequiredParamField: Blockly.FieldImage
): void {
  const block = hideLastRequiredParamField.getSourceBlock() as any;

  if (!block || block.isInFlyout) {
    return;
  }

  Blockly.Events.setGroup(true);
  const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
  (block as any).hideLastRequiredParam(
    (hideLastRequiredParamField as any).args_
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
