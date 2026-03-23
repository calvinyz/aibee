/**
 * @license
 * Copyright 2024 AIBEE
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from "blockly/core";
import { pythonGenerator } from "blockly/python";
import "../extensions/def_rename";
import "../extensions/def_cascade_delete";

/**
 * Block definitions for class declaration and instantiation
 */
export const classesBlocks = [
  {
    type: "classes_def",
    message0: "class %1%2:%3\n%4",
    args0: [
      {
        type: "field_input",
        name: "CLASS_NAME",
        text: "MyClass",
      },
      {
        type: "input_dummy",
        name: "CLASS_NAME_ROW",
      },
      {
        type: "input_dummy",
        name: "END_CLASS_NAME_ROW",
      },
      {
        type: "input_dummy",
        name: "METHODS",
      },
    ],
    colour: 290,
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    tooltip: "Define a new class. Use the checkbox to add a superclass.",
    helpUrl: "",
    extensions: [
      "classes_def_context_menu",
      "def_rename_class",
      "def_cascade_delete_class",
    ],
    mutator: "cls_def_methods_mutator",
  },
  {
    type: "classes_object",
    message0: "%1(%2 %3",
    args0: [
      {
        type: "field_input",
        name: "CLASS_NAME",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
      {
        type: "input_dummy",
        name: "OPTIONAL_PARAMS",
      },
    ],
    output: null,
    colour: 290,
    tooltip: "Create a class object",
    helpUrl: "",
    inputsInline: true,
    mutator: "functions_call_params_mutator",
  },
  {
    type: "classes_def_attribute_get",
    message0: "self.%1",
    args0: [
      {
        type: "field_input",
        name: "ATTR_NAME",
        text: "",
        spellcheck: false,
      },
    ],
    output: "ANY",
    colour: 290,
    tooltip: "Get an attribute of an instance",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "classes_def_attribute_set",
    message0: "set self.%1 to %2",
    args0: [
      {
        type: "field_input",
        name: "ATTR_NAME",
        text: "",
        spellcheck: false,
      },
      {
        type: "input_value",
        name: "VALUE",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 290,
    tooltip: "Set an attribute of an instance",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "classes_def_method_set",
    message0: "set self.%1 to %2",
    args0: [
      {
        type: "field_input",
        name: "METHOD_NAME",
        text: "",
        spellcheck: false,
      },
      {
        type: "input_value",
        name: "VALUE",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 290,
    tooltip: "Set a method of an instance",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "object_attribute_get",
    message0: "%1.%2",
    args0: [
      {
        type: "input_value",
        name: "OBJECT_NAME",
      },
      {
        type: "field_input",
        name: "ATTR_NAME",
        text: "",
        spellcheck: false,
      },
    ],
    output: "ANY",
    colour: 290,
    tooltip: "Get an attribute of an instance",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "object_attribute_set",
    message0: "set %1.%2 to %3",
    args0: [
      {
        type: "input_value",
        name: "OBJECT_NAME",
      },
      {
        type: "field_input",
        name: "ATTR_NAME",
        text: "",
        spellcheck: false,
      },
      {
        type: "input_value",
        name: "VALUE",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 290,
    tooltip: "Set an attribute of an instance",
    helpUrl: "",
    inputsInline: true,
  },
];

/**
 * Custom context menu mixin for classes_def block
 */
Blockly.Extensions.registerMixin("classes_def_context_menu", {
  /**
   * Add custom context menu option to create class instance
   */
  customContextMenu: function (this: Blockly.Block, options: Array<any>) {
    const className = this.getFieldValue("CLASS_NAME");

    // Add option to create instance of this class
    options.push({
      enabled: true,
      text: `Create an instance of class ${className}`,
      callback: () => {
        const workspace = this.workspace;

        // Create a new classes_object block
        const newBlock = workspace.newBlock("classes_object") as any;
        newBlock.setFieldValue(className, "CLASS_NAME");
        newBlock.initSvg();
        newBlock.render();

        // Position the new block near the original
        const xy = this.getRelativeToSurfaceXY();
        newBlock.moveBy(xy.x + 50, xy.y + 100);
      },
    });
  },
});

pythonGenerator.forBlock["classes_def"] = (block: any, generator: any) => {
  const className = block.getFieldValue("CLASS_NAME");

  // Check if there's a superclass
  let superclassCode = "";
  if (block.hasSuperclass_ && block.getInput("SUPERCLASS")) {
    const superclass = generator.valueToCode(
      block,
      "SUPERCLASS",
      generator.ORDER_ATOMIC
    );
    if (superclass) {
      superclassCode = `(${superclass})`;
    }
  }

  // Build the class definition with optional superclass
  let code = `class ${className}${superclassCode}:\n`;

  // Check for the initial METHODS input (for backward compatibility)
  const methodsCode = generator.statementToCode(block, "METHODS");

  // Check if we have a default __init__ from METHODS input
  let hasInit = false;
  if (methodsCode && methodsCode.includes("def __init__")) {
    hasInit = true;
    code += methodsCode;
  }

  // Get the method count from the mutator
  const methodCount = block.methodCount_ || 0;

  // Generate code for each METHOD_x input
  for (let i = 1; i <= methodCount; i++) {
    const methodCode = generator.statementToCode(block, `METHOD_${i}`);
    if (methodCode) {
      // Check if this method is an __init__
      if (methodCode.includes("def __init__")) {
        hasInit = true;
      }
      code += methodCode;
    }
  }

  // If no methods and no __init__, add a default __init__
  if (!hasInit && !methodsCode && methodCount === 0) {
    code += `    def __init__(self):\n`;
    code += `        pass\n`;
  }

  // If we have methods but no __init__, still add one
  if (!hasInit && (methodsCode || methodCount > 0)) {
    // Add __init__ at the beginning of the class
    const classLine = `class ${className}${superclassCode}:\n`;
    code = classLine;
    code += `    def __init__(self):\n`;
    code += `        pass\n`;

    // Then add other methods
    if (methodsCode) {
      code += methodsCode;
    }
    for (let i = 1; i <= methodCount; i++) {
      const methodCode = generator.statementToCode(block, `METHOD_${i}`);
      if (methodCode) {
        code += methodCode;
      }
    }
  }

  return code;
};

pythonGenerator.forBlock["classes_object"] = (block: any, generator: any) => {
  const className = block.getFieldValue("CLASS_NAME");

  // Collect arguments similar to functions_callreturn
  const args: string[] = [];

  // Get the parameter count from extraState
  const paramCount = block.extraState?.paramCount || 0;
  const requiredParams =
    block.data?.required_params || block.requiredParams || [];
  const optionalParams =
    block.data?.optional_params || block.optionalParams || block.params || [];

  // Process all PARAM_n inputs
  for (let i = 0; i < paramCount; i++) {
    const argValue = generator.valueToCode(
      block,
      `PARAM_${i}`,
      generator.ORDER_ATOMIC
    );

    if (argValue) {
      // Check if this is an optional parameter that should use named syntax
      const optParamIndex = i - requiredParams.length;
      if (optParamIndex >= 0 && optParamIndex < optionalParams.length) {
        const optParam = optionalParams[optParamIndex];
        const paramName = optParam.param_name || optParam.name || optParam;
        if (typeof paramName === "string") {
          // Use named parameter for optional params
          args.push(`${paramName}=${argValue}`);
        } else {
          args.push(argValue);
        }
      } else {
        // Required parameter or no parameter info - use positional
        args.push(argValue);
      }
    } else if (i < requiredParams.length) {
      // Required parameter must have a value
      // args.push("None");
    }
    // Skip optional params without values (they'll use their defaults)
  }

  const code = `${className}(${args.join(", ")})`;
  return [code, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["classes_def_attribute_get"] = (
  block: any,
  generator: any
) => {
  const attrName = block.getFieldValue("ATTR_NAME");
  return [`self.${attrName}`, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["classes_def_attribute_set"] = (
  block: any,
  generator: any
) => {
  const attrName = block.getFieldValue("ATTR_NAME");
  const value = generator.valueToCode(block, "VALUE", generator.ORDER_ATOMIC);
  return `self.${attrName} = ${value}\n`;
};

pythonGenerator.forBlock["classes_def_method_set"] = (
  block: any,
  generator: any
) => {
  const methodName = block.getFieldValue("METHOD_NAME");
  const value = generator.valueToCode(block, "VALUE", generator.ORDER_ATOMIC);
  return `self.${methodName} = ${value}\n`;
};

pythonGenerator.forBlock["object_attribute_get"] = (
  block: any,
  generator: any
) => {
  const objectName = generator.valueToCode(
    block,
    "OBJECT_NAME",
    generator.ORDER_ATOMIC
  );
  const attrName = block.getFieldValue("ATTR_NAME");
  return [`${objectName}.${attrName}`, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["object_attribute_set"] = (
  block: any,
  generator: any
) => {
  const objectName = generator.valueToCode(
    block,
    "OBJECT_NAME",
    generator.ORDER_ATOMIC
  );
  const attrName = block.getFieldValue("ATTR_NAME");
  const value = generator.valueToCode(block, "VALUE", generator.ORDER_ATOMIC);
  return `${objectName}.${attrName} = ${value}\n`;
};
