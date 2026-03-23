/**
 * @license
 * Copyright 2024 AIBEE
 * SPDX-License-Identifier: Apache-2.0
 */

import { pythonGenerator } from "blockly/python";

/**
 * Override the default Python generators for variable blocks
 * to ensure case-sensitive variable names are preserved.
 */

// Generator for variables_get block
pythonGenerator.forBlock["variables_get"] = function (
  block: any,
  generator: any
): [string, number] {
  // Get the variable field directly from the block
  const varField = block.getField("VAR");
  if (!varField) {
    return ["", generator.ORDER_ATOMIC];
  }

  // Get the variable model to access the actual variable name
  const varModel = varField.getVariable();
  if (!varModel) {
    return ["", generator.ORDER_ATOMIC];
  }

  // Use the variable model's name which preserves the exact case
  const varName = varModel.name;

  // Return the variable name with appropriate precedence
  return [varName, generator.ORDER_ATOMIC];
};

// Generator for variables_set block
pythonGenerator.forBlock["variables_set"] = function (
  block: any,
  generator: any
): string {
  // Get the variable field directly from the block
  const varField = block.getField("VAR");
  if (!varField) {
    return "";
  }

  // Get the variable model to access the actual variable name
  const varModel = varField.getVariable();
  if (!varModel) {
    return "";
  }

  // Use the variable model's name which preserves the exact case
  const varName = varModel.name;

  // Get the value to assign
  const value =
    generator.valueToCode(block, "VALUE", generator.ORDER_ATOMIC) || "None";

  // Generate the assignment statement
  return `${varName} = ${value}\n`;
};

// Export empty object to make this a module
export {};
