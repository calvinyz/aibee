import * as Blockly from "blockly/core";
import { pythonGenerator } from "blockly/python";

export const tuplesBlocks = [
  {
    type: "tuples_get",
    message0: "%1 %2 %3",
    args0: [
      {
        type: "input_dummy",
        name: "ELEMENTS",
      },
      {
        type: "input_value",
        name: "ELEMENT_1",
      },
      {
        type: "input_value",
        name: "ELEMENT_2",
      },
    ],
    output: "ANY",
    colour: 290,
    tooltip: "Get value of a tuple",
    helpUrl: "",
    inputsInline: true,
    mutator: "tuples_element_mutator",
  },
  {
    type: "tuples_set",
    message0: "set %1 %2 %3 %4",
    args0: [
      {
        type: "input_dummy",
        name: "ELEMENTS",
      },
      {
        type: "input_value",
        name: "ELEMENT_1",
      },
      {
        type: "input_value",
        name: "ELEMENT_2",
      },
      {
        type: "input_value",
        name: "VALUE",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 290,
    tooltip: "Set value of a tuple",
    helpUrl: "",
    inputsInline: true,
    mutator: "tuples_element_mutator",
  },
];

pythonGenerator.forBlock["tuples_get"] = (block: any, generator: any) => {
  const elementCount = block.elementCount_ || 2;
  const elements = [];

  // Process each element and wrap nested tuples in parentheses
  for (let i = 1; i <= elementCount; i++) {
    // Get the connected block to check if it's a nested tuple
    const inputConnection = block.getInput(`ELEMENT_${i}`)?.connection;
    const connectedBlock = inputConnection?.targetBlock();

    // Check if this element is itself a tuple
    const isNestedTuple =
      connectedBlock && connectedBlock.type === "tuples_get";

    // Get the element code with appropriate precedence
    // Use ORDER_ATOMIC for nested tuples to preserve their parentheses if needed
    const element = generator.valueToCode(
      block,
      `ELEMENT_${i}`,
      isNestedTuple ? generator.ORDER_COLLECTION : generator.ORDER_ATOMIC
    );

    if (element) {
      // If it's a nested tuple and doesn't already have parentheses, add them
      if (isNestedTuple && !element.startsWith("(")) {
        elements.push(`(${element})`);
      } else {
        elements.push(element);
      }
    }
  }

  // Check if this tuple itself needs parentheses
  const parent = block.getParent();
  let needsParentheses = true;

  // If parent is also a tuple, check the context
  if (parent && parent.type === "tuples_get") {
    // Check if the parent tuple is connected to a for loop as the loop variable
    const grandParent = parent.getParent();
    const isForLoopVariable =
      grandParent &&
      grandParent.type === "controls_forEach_varInput" &&
      grandParent.getInput("VAR")?.connection?.targetBlock() === parent;

    // Only add parentheses if the parent tuple is NOT a for loop variable
    // When it's a for loop variable, the nested tuples already have correct parentheses
    if (!isForLoopVariable) {
      needsParentheses = false;
    }
  }

  const tupleStr = elements.join(", ");
  return [needsParentheses ? `(${tupleStr})` : tupleStr, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["tuples_set"] = (block: any, generator: any) => {
  const elementCount = block.elementCount_ || 2;
  const elements = [];

  // Process each element and wrap nested tuples in parentheses
  for (let i = 1; i <= elementCount; i++) {
    // Get the connected block to check if it's a nested tuple
    const inputConnection = block.getInput(`ELEMENT_${i}`)?.connection;
    const connectedBlock = inputConnection?.targetBlock();

    // Check if this element is itself a tuple
    const isNestedTuple =
      connectedBlock && connectedBlock.type === "tuples_get";

    // Get the element code
    const element = generator.valueToCode(
      block,
      `ELEMENT_${i}`,
      isNestedTuple ? generator.ORDER_COLLECTION : generator.ORDER_ATOMIC
    );

    if (element) {
      // If it's a nested tuple and doesn't already have parentheses, add them
      if (isNestedTuple && !element.startsWith("(")) {
        elements.push(`(${element})`);
      } else {
        elements.push(element);
      }
    }
  }

  const value = generator.valueToCode(block, "VALUE", generator.ORDER_ATOMIC);
  return `${elements.join(", ")} = ${value}\n`;
};
