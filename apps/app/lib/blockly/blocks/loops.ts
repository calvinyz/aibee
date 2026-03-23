/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Loop control blocks for Blockly.
 */

import { pythonGenerator } from "blockly/python";

/**
 * Block definitions for loop control structures
 */
export const loopsBlocks = [
  {
    type: "controls_forEach_varInput",
    message0: "for %1 in %2 %3 do %4",
    args0: [
      {
        type: "input_value",
        name: "VAR",
      },
      {
        type: "input_value",
        name: "LIST",
      },
      {
        type: "input_dummy",
      },
      {
        type: "input_statement",
        name: "DO",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 120,
    tooltip: "For each loop with variable input",
    helpUrl: "",
  },
  {
    type: "break",
    message0: "break",
    args0: [],
    previousStatement: null,
    colour: 120,
    tooltip: "Break statement",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "continue",
    message0: "continue",
    args0: [],
    previousStatement: null,
    colour: 120,
    tooltip: "Continue statement",
    helpUrl: "",
    inputsInline: true,
  },
];

/**
 * Python code generation for controls_forEach_varInput block
 */
pythonGenerator.forBlock["controls_forEach_varInput"] = (
  block: any,
  generator: any
) => {
  // Get the loop variable (now as an input value instead of field)
  // Use ORDER_ATOMIC to preserve tuple structure without unnecessary parentheses
  const loopVar =
    generator.valueToCode(block, "VAR", generator.ORDER_ATOMIC) || "i";

  // Get the list to iterate over
  // Use ORDER_ATOMIC to ensure proper precedence for the iterable
  const list =
    generator.valueToCode(block, "LIST", generator.ORDER_ATOMIC) || "[]";

  // Get the loop body
  let branch = generator.statementToCode(block, "DO");
  branch = generator.addLoopTrap(branch, block.id) || generator.PASS;

  // Generate the Python for loop
  const code = `for ${loopVar} in ${list}:\n${branch}`;
  return code;
};

/**
 * Python code generation for break block
 */
pythonGenerator.forBlock["break"] = () => {
  return "break\n";
};

/**
 * Python code generation for continue block
 */
pythonGenerator.forBlock["continue"] = () => {
  return "continue\n";
};