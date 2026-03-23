/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Define custom blocks for file operations.
 */

import { pythonGenerator } from "blockly/python";

export const filesBlocks = [
  {
    type: "file",
    message0: "%1%2",
    args0: [
      {
        type: "field_input",
        name: "FILE",
      },
      {
        type: "input_dummy",
        name: "FILE_CONTAINER",
      }
    ],
    output: "String",
    colour: 280,
    tooltip: "A file can be uploaded or downloaded",
    helpUrl: "",
    mutator: "file_mutator",
  },
];

// Python code generator
pythonGenerator.forBlock["file"] = (block: any, generator: any) => {
  const file = block.getFieldValue("FILE");
  // Return the filename as a string
  return [`'_FILE_/${file}'`, generator.ORDER_ATOMIC];
};
