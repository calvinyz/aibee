/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview List manipulation blocks for Blockly.
 */

import { pythonGenerator } from "blockly/python";

/**
 * Block definitions for list item access and modification
 */
export const listsBlocks = [
  {
    type: "lists_item_get",
    message0: "%1[%2",
    args0: [
      {
        type: "input_value",
        name: "LIST",
      },
      {
        type: "input_dummy",
        name: "OPEN_BRACKET",
      },
    ],
    output: null,
    colour: 260,
    tooltip: "Get an item from a list",
    helpUrl: "",
    inputsInline: true,
    mutator: "list_item_mutator",
  },
  {
    type: "lists_item_set",
    message0: "set %1[%2 %3",
    args0: [
      {
        type: "input_value",
        name: "LIST",
      },
      {
        type: "input_dummy",
        name: "OPEN_BRACKET",
      },
      {
        type: "input_value",
        name: "VALUE",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 260,
    tooltip: "Set an item in a list",
    helpUrl: "",
    inputsInline: true,
    mutator: "list_item_mutator",
  },
  {
    type: "lists_literal",
    message0: "[%1%2",
    args0: [
      {
        type: "input_dummy",
        name: "LIST",
      },
      {
        type: "input_dummy",
        name: "CLOSE_BRACKET",
      },
    ],
    output: null,
    colour: 260,
    tooltip: "Create a list literal",
    helpUrl: "",
    inputsInline: true,
    mutator: "list_item_mutator",
  },
  {
    type: "lists_slicing_start_end",
    message0: "%1:%2",
    args0: [
      {
        type: "input_value",
        name: "START",
      },
      {
        type: "input_value",
        name: "END",
      },
    ],
    output: "LIST",
    colour: 260,
    tooltip: "Create a list slicing from the start index to the end index",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "lists_slicing_start",
    message0: "%1:",
    args0: [
      {
        type: "input_value",
        name: "START",
      },
    ],
    output: "LIST",
    colour: 260,
    tooltip: "Create a list slicing from the start index to list end",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "lists_slicing_end",
    message0: ":%1",
    args0: [
      {
        type: "input_value",
        name: "END",
      },
    ],
    output: "LIST",
    colour: 260,
    tooltip: "Create a list slicing from the list start to the end index",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "lists_slicing_all",
    message0: ":",
    args0: [],
    output: "LIST",
    colour: 260,
    tooltip:
      "A colon operator for creating a shallow copy of a list or a dimension of a multi-dimensional list",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "lists_accessor_get",
    message0: "%1[%2",
    args0: [
      {
        type: "input_value",
        name: "LIST",
      },
      {
        type: "input_dummy",
        name: "OPEN_BRACKET",
      },
    ],
    output: "ANY",
    colour: 260,
    tooltip: "Get an item from a list using an accessor",
    helpUrl: "",
    inputsInline: true,
    mutator: "list_item_mutator",
  },
  {
    type: "lists_accessor_set",
    message0: "set %1[%2 %3",
    args0: [
      {
        type: "input_value",
        name: "LIST",
      },
      {
        type: "input_dummy",
        name: "OPEN_BRACKET",
      },
      {
        type: "input_value",
        name: "VALUE",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 260,
    tooltip: "Set an item in a list using an accessor",
    helpUrl: "",
    inputsInline: true,
    mutator: "list_item_mutator",
  },
];

/**
 * Python code generation for lists_item_get block
 */
pythonGenerator.forBlock["lists_item_get"] = (block: any, generator: any) => {
  // Get the list
  const list =
    generator.valueToCode(block, "LIST", generator.ORDER_ATOMIC) || "[]";

  // Get the index count from the mutator
  const indexCount = block.listItemIndexCount_ || 1;

  // Build the index access string
  let indexAccess = "";
  for (let i = 1; i <= indexCount; i++) {
    indexAccess += "[";
    const index =
      generator.valueToCode(block, `INDEX_${i}`, generator.ORDER_ATOMIC) || "0";
    indexAccess += `${index}]`;
  }

  // Generate the Python code for list item access
  const code = `${list}${indexAccess}`;
  return [code, generator.ORDER_ATOMIC];
};

/**
 * Python code generation for lists_item_set block
 */
pythonGenerator.forBlock["lists_item_set"] = (block: any, generator: any) => {
  // Get the list
  const list =
    generator.valueToCode(block, "LIST", generator.ORDER_ATOMIC) || "[]";

  // Get the index count from the mutator
  const indexCount = block.listItemIndexCount_ || 1;

  // Build the index access string
  let indexAccess = "";
  for (let i = 1; i <= indexCount; i++) {
    indexAccess += "[";
    const index =
      generator.valueToCode(block, `INDEX_${i}`, generator.ORDER_ATOMIC) || "0";
    indexAccess += `${index}]`;
  }

  // Get the value to set
  const value =
    generator.valueToCode(block, "VALUE", generator.ORDER_ATOMIC) || "None";

  // Generate the Python code for list item assignment
  const code = `${list}${indexAccess} = ${value}\n`;
  return code;
};

/**
 * Python code generation for lists_literal block
 */
pythonGenerator.forBlock["lists_literal"] = (block: any, generator: any) => {
  // Get the index count from the mutator
  const indexCount = block.listItemIndexCount_ || 1;

  // Collect all the elements
  const elements = [];
  for (let i = 1; i <= indexCount; i++) {
    const element =
      generator.valueToCode(block, `INDEX_${i}`, generator.ORDER_ATOMIC) ||
      "None";
    elements.push(element);
  }

  // Generate the Python code for list literal
  const code = `[${elements.join(", ")}]`;
  return [code, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["lists_slicing_start_end"] = (
  block: any,
  generator: any
) => {
  const start = generator.valueToCode(block, "START", generator.ORDER_ATOMIC);
  const end = generator.valueToCode(block, "END", generator.ORDER_ATOMIC);
  return [`[${start}:${end}]`, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["lists_slicing_start"] = (
  block: any,
  generator: any
) => {
  const start = generator.valueToCode(block, "START", generator.ORDER_ATOMIC);
  return [`[${start}:]`, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["lists_slicing_end"] = (
  block: any,
  generator: any
) => {
  const end = generator.valueToCode(block, "END", generator.ORDER_ATOMIC);
  return [`[:${end}]`, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["lists_slicing_all"] = (
  block: any,
  generator: any
) => {
  return [":", generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["lists_accessor_get"] = (
  block: any,
  generator: any
) => {
  // Get the list
  const list =
    generator.valueToCode(block, "LIST", generator.ORDER_ATOMIC) || "[]";

  // Get the index count from the mutator
  const indexCount = block.listItemIndexCount_ || 1;

  // Collect all the elements
  const elements = [];
  for (let i = 1; i <= indexCount; i++) {
    const element =
      generator.valueToCode(block, `INDEX_${i}`, generator.ORDER_ATOMIC) ||
      "None";
    elements.push(element);
  }

  // Generate the Python code for list literal
  const code = `${list}[${elements.join(", ")}]`;
  return [code, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["lists_accessor_set"] = (
  block: any,
  generator: any
) => {
  const list =
    generator.valueToCode(block, "LIST", generator.ORDER_ATOMIC) || "[]";

  // Get the index count from the mutator
  const indexCount = block.listItemIndexCount_ || 1;

  // Build the index access string
  let indexAccess = "";
  for (let i = 1; i <= indexCount; i++) {
    const index =
      generator.valueToCode(block, `INDEX_${i}`, generator.ORDER_ATOMIC) || "0";
    if (i > 1) {
      indexAccess += ", ";
    }
    indexAccess += `${index}`;
  }

  // Get the value to set
  const value =
    generator.valueToCode(block, "VALUE", generator.ORDER_ATOMIC) || "None";

  // Generate the Python code for list item assignment
  const code = `${list}[${indexAccess}] = ${value}\n`;
  return code;
};
