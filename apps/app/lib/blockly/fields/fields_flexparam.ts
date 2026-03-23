/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Field for hiding the flexiable (*args) parameter.
 */

import * as Blockly from "blockly/core";
import { getExtraBlockState } from "../utils";

/**
 * Creates a field for hiding the last flexible (*args) parameter.
 * @returns The created field.
 */
export function createHideLastFlexParamField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%23757575' stroke='%23616161' stroke-width='1'/%3E\
    %3Ctext x='10' y='14' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E*-%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Hide last flexible (*args) parameter",
    onClickHideLastFlexParam_
  );
  field.setTooltip("Remove last flexible (*args) parameter");
  return field;
}

/**
 * Creates a field for showing the next flexible (*args) parameter.
 * @returns The created field.
 */
export function createShowNextFlexParamField(): Blockly.FieldImage {
  const field = new Blockly.FieldImage(
    "data:image/svg+xml,\
    %3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'%3E\
    %3Crect x='1' y='1' width='18' height='18' rx='3' fill='%23795548' stroke='%235D4037' stroke-width='1'/%3E\
    %3Ctext x='10' y='14' text-anchor='middle' font-family='monospace' font-size='10' font-weight='bold' fill='white'%3E*+%3C/text%3E\
    %3C/svg%3E",
    20,
    20,
    "Show next flexible (*args) parameter",
    onClickShowNextFlexParam_
  );
  field.setTooltip("Add flexible (*args) parameter");
  return field;
}

/**
 * Calls block.hideLastFlexParam(args) when the hide last flex parameter field is clicked.
 * @param hideLastFlexParamField The field being clicked.
 */
function onClickHideLastFlexParam_(hideLastFlexParamField: Blockly.FieldImage): void {
    const block = hideLastFlexParamField.getSourceBlock();
  
    if (!block || block.isInFlyout) {
      return;
    }
  
    Blockly.Events.setGroup(true);
    const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
    (block as any).hideLastFlexParam((hideLastFlexParamField as any).args_);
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
   * Calls block.showNextFlexParam(args) when the show next flex parameter field is clicked.
   * @param showNextFlexParamField The field being clicked.
   */
  function onClickShowNextFlexParam_(showNextFlexParamField: Blockly.FieldImage): void {
    const block = showNextFlexParamField.getSourceBlock();
  
    if (!block || block.isInFlyout) {
      return;
    }
  
    Blockly.Events.setGroup(true);
    const oldExtraState = getExtraBlockState(block as Blockly.BlockSvg);
    (block as any).showNextFlexParam((showNextFlexParamField as any).args_);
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
