import { Order, pythonGenerator } from "blockly/python";

export const extraBlocks = [
  {
    type: "with",
    message0: "with %1 %2",
    args0: [
      {
        type: "input_value",
        name: "WITH",
      },
      {
        type: "input_statement",
        name: "STATEMENT",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 120,
    tooltip: "With statement",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "with_as",
    message0: "with %1 as %2 %3",
    args0: [
      {
        type: "input_value",
        name: "WITH",
      },
      {
        type: "input_value",
        name: "AS",
      },
      {
        type: "input_statement",
        name: "STATEMENT",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 120,
    tooltip: "With statement with as",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "augmented_assignment",
    message0: "%1 %2 %3",
    args0: [
      {
        type: "input_value",
        name: "VAR",
      },
      {
        type: "field_dropdown",
        name: "OPERATOR",
        options: [
          ["+=", "ADD_ASSIGN"],
          ["-=", "SUB_ASSIGN"],
          ["*=", "MUL_ASSIGN"],
          ["/=", "DIV_ASSIGN"],
          ["//=", "FLOOR_DIV_ASSIGN"],
          ["%=", "MOD_ASSIGN"],
          ["**=", "POW_ASSIGN"],
          ["&=", "AND_ASSIGN"],
          ["|=", "OR_ASSIGN"],
          ["^=", "XOR_ASSIGN"],
          ["<<=", "LSHIFT_ASSIGN"],
          [">>=", "RSHIFT_ASSIGN"],
        ],
      },
      {
        type: "input_value",
        name: "VALUE",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 120,
    tooltip: "Augmented assignment",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "f_string",
    message0: "%1",
    args0: [
      {
        type: "input_dummy",
        name: "TEMPLATE",
      },
    ],
    output: "String",
    colour: 160,
    tooltip: "Python f-string (formatted string literal)",
    helpUrl: "",
    inputsInline: true,
    mutator: "f_string_mutator",
  },
  {
    type: "constants_literal",
    message0: "%1",
    args0: [
      {
        type: "field_input",
        name: "CONSTANT",
      },
    ],
    output: null,
    colour: 160,
    tooltip: "A literal constant",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "dict_literal",
    message0: "{%1%2",
    args0: [
      {
        type: "input_dummy",
        name: "DICT",
      },
      {
        type: "input_dummy",
        name: "CLOSE_BRACE",
      },
    ],
    output: null,
    colour: 290,
    tooltip: "Create a dictionary literal",
    helpUrl: "",
    inputsInline: true,
    mutator: "dict_item_mutator",
  },
];

pythonGenerator.forBlock["with"] = (block: any, generator: any) => {
  // Get the context expression from the WITH input (now a value input)
  const context = generator.valueToCode(block, "WITH", generator.ORDER_ATOMIC);

  // Get the body statements
  let body = generator.statementToCode(block, "STATEMENT");
  body = body || generator.PASS;

  // If we have context, generate a proper with statement
  if (context) {
    return `with ${context}:\n${body}`;
  } else {
    // No context provided, generate a comment placeholder
    return `# with statement (context expression needed)\n${body}`;
  }
};

pythonGenerator.forBlock["with_as"] = (block: any, generator: any) => {
  // Get the context expression from the WITH input
  const context = generator.valueToCode(block, "WITH", generator.ORDER_ATOMIC);

  // Get the variable from the AS input
  const asVar = generator.valueToCode(block, "AS", generator.ORDER_ATOMIC);

  // Get the body statements
  let body = generator.statementToCode(block, "STATEMENT");
  body = body || generator.PASS;

  // Generate the with statement with as clause
  if (context && asVar) {
    return `with ${context} as ${asVar}:\n${body}`;
  } else if (context) {
    // No as variable, just use regular with
    return `with ${context}:\n${body}`;
  } else {
    // No context provided, generate a comment placeholder
    return `# with statement (context expression needed)\n${body}`;
  }
};

pythonGenerator.forBlock["augmented_assignment"] = (
  block: any,
  generator: any
) => {
  // Get the variable
  const varCode =
    generator.valueToCode(block, "VAR", generator.ORDER_ATOMIC) || "";

  // Get the operator
  const operator = block.getFieldValue("OPERATOR");

  // Map operator values to Python operators
  const operatorMap: { [key: string]: string } = {
    ADD_ASSIGN: "+=",
    SUB_ASSIGN: "-=",
    MUL_ASSIGN: "*=",
    DIV_ASSIGN: "/=",
    FLOOR_DIV_ASSIGN: "//=",
    MOD_ASSIGN: "%=",
    POW_ASSIGN: "**=",
    AND_ASSIGN: "&=",
    OR_ASSIGN: "|=",
    XOR_ASSIGN: "^=",
    LSHIFT_ASSIGN: "<<=",
    RSHIFT_ASSIGN: ">>=",
  };

  const op = operatorMap[operator] || "+=";

  // Get the value
  const value =
    generator.valueToCode(block, "VALUE", generator.ORDER_ATOMIC) || "0";

  // Generate the augmented assignment
  return `${varCode} ${op} ${value}\n`;
};

pythonGenerator.forBlock["f_string"] = (block: any, generator: any) => {
  // Build the f-string from the parts stored in the mutator
  let fStringContent = "";

  // Helper function to escape special characters in string literals
  const escapeStringLiteral = (str: string): string => {
    return str
      .replace(/\\/g, "\\\\") // Escape backslashes first
      .replace(/\n/g, "\\n") // Escape newlines
      .replace(/\r/g, "\\r") // Escape carriage returns
      .replace(/\t/g, "\\t") // Escape tabs
      .replace(/"/g, '\\"'); // Escape double quotes for f-strings
  };

  // Get the parts from the block's mutator data
  const parts = block.parts_ || [];

  parts.forEach((part: any, index: number) => {
    if (part.type === "text") {
      // Get the text field value
      const textField = block.getField(`TEXT_${index}`);
      if (textField) {
        const rawText = textField.getValue() || part.value || "";
        // Escape special characters in the text
        fStringContent += escapeStringLiteral(rawText);
      }
    } else if (part.type === "expression") {
      // Get the expression input value
      const exprCode = generator.valueToCode(
        block,
        `EXPR_${index}`,
        generator.ORDER_ATOMIC
      );
      if (exprCode) {
        fStringContent += `{${exprCode}}`;
      } else {
        fStringContent += "{}";
      }
    }
  });

  // Return the f-string
  const code = `f"${fStringContent}"`;
  return [code, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["constants_literal"] = (
  block: any,
  generator: any
) => {
  const cst = block.getFieldValue("CONSTANT");

  // Check if the constant looks like a string literal (starts and ends with quotes)
  // If it does, we need to escape special characters within the quotes
  if (cst && typeof cst === "string") {
    // Check if it's already a quoted string
    const singleQuoteMatch = cst.match(/^'([\s\S]*)'$/);
    const doubleQuoteMatch = cst.match(/^"([\s\S]*)"$/);
    const tripleSingleMatch = cst.match(/^'''([\s\S]*)'''$/);
    const tripleDoubleMatch = cst.match(/^"""([\s\S]*)"""$/);

    if (tripleSingleMatch) {
      // Triple single quoted string - preserve as is but escape any ''' inside
      const content = tripleSingleMatch[1].replace(/'''/g, "\\'\\'\\'");
      return [`'''${content}'''`, generator.ORDER_ATOMIC];
    } else if (tripleDoubleMatch) {
      // Triple double quoted string - preserve as is but escape any """ inside
      const content = tripleDoubleMatch[1].replace(/"""/g, '\\"\\"\\"');
      return [`"""${content}"""`, generator.ORDER_ATOMIC];
    } else if (singleQuoteMatch) {
      // Single quoted string - escape special characters
      const content = singleQuoteMatch[1]
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r")
        .replace(/\t/g, "\\t")
        .replace(/'/g, "\\'");
      return [`'${content}'`, generator.ORDER_ATOMIC];
    } else if (doubleQuoteMatch) {
      // Double quoted string - escape special characters
      const content = doubleQuoteMatch[1]
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r")
        .replace(/\t/g, "\\t")
        .replace(/"/g, '\\"');
      return [`"${content}"`, generator.ORDER_ATOMIC];
    }
  }

  // Not a string literal, return as is (could be number, boolean, None, etc.)
  return [cst, generator.ORDER_ATOMIC];
};

/**
 * Python code generation for dict_literal block
 */
pythonGenerator.forBlock["dict_literal"] = (block: any, generator: any) => {
  // Get the item count from the mutator
  const itemCount = block.dictItemCount_ || 0;

  // Build the dictionary
  const items: string[] = [];

  for (let i = 1; i <= itemCount; i++) {
    // Get the key
    const key =
      generator.valueToCode(block, `KEY_${i}`, generator.ORDER_ATOMIC) || "''";

    // Get the value
    const value =
      generator.valueToCode(block, `VALUE_${i}`, generator.ORDER_ATOMIC) ||
      "None";

    items.push(`${key}: ${value}`);
  }

  // Create the dictionary literal
  const dictLiteral = items.length > 0 ? `{${items.join(", ")}}` : "{}";

  return [dictLiteral, generator.ORDER_ATOMIC];
};
