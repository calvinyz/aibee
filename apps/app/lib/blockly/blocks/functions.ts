/**
 * @license
 * Copyright 2024 AIBEE
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from "blockly/core";
import { pythonGenerator } from "blockly/python";
import "../extensions/def_rename";
import "../extensions/def_cascade_delete";
import "../extensions/def_params_sync";

/**
 * Block definitions for function declaration and calls
 */
export const functionsBlocks = [
  {
    type: "functions_defnoreturn",
    message0: "def %1 (%2) \n%3",
    args0: [
      {
        type: "field_input",
        name: "FUNC_NAME",
        text: "my_function",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
      {
        type: "input_statement",
        name: "FUNC_STATEMENT",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: "Define a function that does not return a value",
    helpUrl: "",
    mutator: "functions_def_params_mutator",
    extensions: [
      "functions_def_context_menu",
      "def_rename_function",
      "def_cascade_delete_function",
      "def_params_sync",
    ],
    inputsInline: true,
  },
  {
    type: "functions_defreturn",
    message0: "def %1(%2) \n%3",
    args0: [
      {
        type: "field_input",
        name: "FUNC_NAME",
        text: "my_function",
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
      {
        type: "input_statement",
        name: "FUNC_STATEMENT",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: "Define a function that returns a value",
    helpUrl: "",
    mutator: "functions_def_params_mutator",
    extensions: [
      "functions_def_context_menu",
      "def_rename_function",
      "def_cascade_delete_function",
      "def_params_sync",
    ],
    inputsInline: true,
  },
  {
    type: "class_methods_defnoreturn",
    message0: "def %1 (self, %2) \n%3",
    args0: [
      {
        type: "field_input",
        name: "FUNC_NAME",
        text: "my_function",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
      {
        type: "input_statement",
        name: "FUNC_STATEMENT",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: "Define a class method that does not return a value",
    helpUrl: "",
    mutator: "functions_def_params_mutator",
    extensions: [
      "class_methods_def_context_menu",
      "def_rename_function",
      "def_cascade_delete_function",
      "def_params_sync",
    ],
    inputsInline: true,
  },
  {
    type: "class_methods_defreturn",
    message0: "def %1(self, %2) \n%3",
    args0: [
      {
        type: "field_input",
        name: "FUNC_NAME",
        text: "my_function",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
      {
        type: "input_statement",
        name: "FUNC_STATEMENT",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: "Define a class method that returns a value",
    helpUrl: "",
    mutator: "functions_def_params_mutator",
    extensions: [
      "class_methods_def_context_menu",
      "def_rename_function",
      "def_cascade_delete_function",
      "def_params_sync",
    ],
    inputsInline: true,
  },
  {
    type: "functions_callnoreturn",
    message0: "%1(%2",
    args0: [
      {
        type: "field_input",
        name: "FUNC_NAME",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: "Call a function that does not return a value",
    helpUrl: "",
    inputsInline: true,
    mutator: "functions_call_params_mutator",
  },
  {
    type: "functions_callreturn",
    message0: "%1(%2",
    args0: [
      {
        type: "field_input",
        name: "FUNC_NAME",
        text: "my_function",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
    ],
    output: null,
    colour: 210,
    tooltip: "Call a function that returns a value",
    helpUrl: "",
    inputsInline: true,
    mutator: "functions_call_params_mutator",
  },
  {
    type: "class_methods_callnoreturn",
    message0: "self.%1(%2",
    args0: [
      {
        type: "field_input",
        name: "FUNC_NAME",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: "Call a class method that does not return a value",
    helpUrl: "",
    inputsInline: true,
    mutator: "functions_call_params_mutator",
  },
  {
    type: "class_methods_callreturn",
    message0: "self.%1(%2",
    args0: [
      {
        type: "field_input",
        name: "FUNC_NAME",
        text: "my_function",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
    ],
    output: null,
    colour: 210,
    tooltip: "Call a class method that returns a value",
    helpUrl: "",
    inputsInline: true,
    mutator: "functions_call_params_mutator",
  },
  {
    type: "object_methods_callnoreturn",
    message0: "%1.%2(%3",
    args0: [
      {
        type: "input_value",
        name: "OBJECT_NAME",
      },
      {
        type: "field_input",
        name: "FUNC_NAME",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: "Call a class method that does not return a value",
    helpUrl: "",
    inputsInline: true,
    mutator: "functions_call_params_mutator",
  },
  {
    type: "object_methods_callreturn",
    message0: "%1.%2(%3",
    args0: [
      {
        type: "input_value",
        name: "OBJECT_NAME",
      },
      {
        type: "field_input",
        name: "FUNC_NAME",
        text: "my_function",
        spellcheck: false,
      },
      {
        type: "input_dummy",
        name: "PARAMS",
      },
    ],
    output: null,
    colour: 210,
    tooltip: "Call a class method that returns a value",
    helpUrl: "",
    inputsInline: true,
    mutator: "functions_call_params_mutator",
  },
  {
    type: "return_value",
    message0: "return %1",
    args0: [
      {
        type: "input_value",
        name: "VALUE",
      },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: "Return a value",
    helpUrl: "",
    inputsInline: true,
  },
  {
    type: "return_novalue",
    message0: "return",
    args0: [],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
    tooltip: "Return without a value",
    helpUrl: "",
    inputsInline: true,
  },
];

/**
 * Custom context menu mixin for function definition blocks
 */
Blockly.Extensions.registerMixin("functions_def_context_menu", {
  /**
   * Add custom context menu option to create function call
   */
  customContextMenu: function (this: Blockly.Block, options: Array<any>) {
    const functionName = this.getFieldValue("FUNC_NAME");
    const isReturnType = this.type === "functions_defreturn";

    // Add option to call this function
    options.push({
      enabled: true,
      text: `Call ${functionName}`,
      callback: () => {
        const workspace = this.workspace;

        // Create appropriate function call block based on return type
        const blockType = isReturnType
          ? "functions_callreturn"
          : "functions_callnoreturn";
        const newBlock = workspace.newBlock(blockType) as any;
        newBlock.setFieldValue(functionName, "FUNC_NAME");
        newBlock.initSvg();
        newBlock.render();

        // Position the new block near the original
        const xy = this.getRelativeToSurfaceXY();
        newBlock.moveBy(xy.x + 50, xy.y + 100);
      },
    });
  },
});

Blockly.Extensions.registerMixin("class_methods_def_context_menu", {
  /**
   * Add custom context menu option to create function call
   */
  customContextMenu: function (this: Blockly.Block, options: Array<any>) {
    const functionName = this.getFieldValue("FUNC_NAME");
    const isReturnType = this.type === "class_methods_defreturn";

    // Add option to call this function
    options.push({
      enabled: true,
      text: `Call ${functionName}`,
      callback: () => {
        const workspace = this.workspace;

        // Create appropriate function call block based on return type
        const blockType = isReturnType
          ? "class_methods_callreturn"
          : "class_methods_callnoreturn";
        const newBlock = workspace.newBlock(blockType) as any;
        newBlock.setFieldValue(functionName, "FUNC_NAME");
        newBlock.initSvg();
        newBlock.render();

        // Position the new block near the original
        const xy = this.getRelativeToSurfaceXY();
        newBlock.moveBy(xy.x + 50, xy.y + 100);
      },
    });
  },
});

const functionsDefNoReturnGenerator = (block: any, generator: any): string => {
  const functionName = block.getFieldValue("FUNC_NAME");

  // Collect parameters from the mutator
  const paramsList: string[] =
    block.type === "class_methods_defnoreturn" ? ["self"] : [];

  // Get required parameters first (without default values)
  if (block.requiredParams && Array.isArray(block.requiredParams)) {
    block.requiredParams.forEach((paramName: string, index: number) => {
      const fieldName = block.getFieldValue(`REQD_PARAM_NAME_${index}`);
      if (fieldName) {
        paramsList.push(fieldName);
      } else if (paramName) {
        paramsList.push(paramName);
      }
    });
  }

  // Get optional parameters (with default values)
  // Check both optionalParams and params for backwards compatibility
  const optionalParams = block.optionalParams || block.params;
  if (optionalParams && Array.isArray(optionalParams)) {
    optionalParams.forEach((param: any, index: number) => {
      const paramName =
        block.getFieldValue(`PARAM_NAME_${index}`) || param.param_name;
      const defaultValue =
        block.getFieldValue(`DEFAULT_VALUE_${index}`) || param.default_value;

      if (paramName) {
        paramsList.push(`${paramName}=${defaultValue}`);
      }
    });
  }

  // Generate the function body
  let body = generator.statementToCode(block, "FUNC_STATEMENT");
  body = body || generator.PASS;

  // Build the function definition
  const code = `def ${functionName}(${paramsList.join(", ")}):\n${body}`;

  return code;
};

pythonGenerator.forBlock["functions_defnoreturn"] =
  functionsDefNoReturnGenerator;
pythonGenerator.forBlock["class_methods_defnoreturn"] =
  functionsDefNoReturnGenerator;

const functionsDefReturnGenerator = (block: any, generator: any): string => {
  const functionName = block.getFieldValue("FUNC_NAME");

  // Collect parameters from the mutator
  const paramsList: string[] =
    block.type === "class_methods_defreturn" ? ["self"] : [];

  // Get required parameters first (without default values)
  if (block.requiredParams && Array.isArray(block.requiredParams)) {
    block.requiredParams.forEach((paramName: string, index: number) => {
      const fieldName = block.getFieldValue(`REQD_PARAM_NAME_${index}`);
      if (fieldName) {
        paramsList.push(fieldName);
      } else if (paramName) {
        paramsList.push(paramName);
      }
    });
  }

  // Get optional parameters (with default values)
  // Check both optionalParams and params for backwards compatibility
  const optionalParams = block.optionalParams || block.params;
  if (optionalParams && Array.isArray(optionalParams)) {
    optionalParams.forEach((param: any, index: number) => {
      const paramName =
        block.getFieldValue(`PARAM_NAME_${index}`) || param.param_name;
      const defaultValue =
        block.getFieldValue(`DEFAULT_VALUE_${index}`) || param.default_value;

      if (paramName) {
        paramsList.push(`${paramName}=${defaultValue}`);
      }
    });
  }

  // Generate the function body
  let body = generator.statementToCode(block, "FUNC_STATEMENT");
  
  // Build the function definition
  let code = `def ${functionName}(${paramsList.join(", ")}):\n`;

  if (body) {
    code += body;
    // Check if body already contains a return statement
    // If not, add a return None statement with proper indentation
    if (!body.includes("return")) {
      code += `${generator.INDENT}return None\n`;
    }
  } else {
    // If no body, add return None statement
    code += `${generator.INDENT}return None\n`;
  }

  return code;
};

pythonGenerator.forBlock["functions_defreturn"] = functionsDefReturnGenerator;
pythonGenerator.forBlock["class_methods_defreturn"] =
  functionsDefReturnGenerator;

const functionsCallNoReturnGenerator = (block: any, generator: any): string => {
  const functionName = block.getFieldValue("FUNC_NAME");

  // Collect arguments
  const args: string[] = [];

  // With the new custom mutator, all parameters use PARAM_n pattern
  // The paramCount in extraState tells us how many parameters we have
  const paramCount = block.extraState?.paramCount || block.paramCount_ || 0;

  // Get parameter information from data or block properties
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
      args.push("None");
    }
    // Skip optional params without values (they'll use their defaults)
  }

  const code = `${functionName}(${args.join(", ")})`;

  // Statement blocks in Blockly Python generator should return code with newline
  // This follows the pattern used by built-in Python blocks
  return code + "\n";
};

pythonGenerator.forBlock["functions_callnoreturn"] =
  functionsCallNoReturnGenerator;

const classMethodsCallNoReturnGenerator = (
  block: any,
  generator: any
): string => {
  const functionName = block.getFieldValue("FUNC_NAME");

  // Collect arguments
  const args: string[] = [];

  // With the new custom mutator, all parameters use PARAM_n pattern
  // The paramCount in extraState tells us how many parameters we have
  const paramCount = block.extraState?.paramCount || block.paramCount_ || 0;

  // Get parameter information from data or block properties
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
      args.push("None");
    }
    // Skip optional params without values (they'll use their defaults)
  }

  const code = `self.${functionName}(${args.join(", ")})`;

  // Statement blocks in Blockly Python generator should return code with newline
  // This follows the pattern used by built-in Python blocks
  return code + "\n";
};

pythonGenerator.forBlock["class_methods_callnoreturn"] =
  classMethodsCallNoReturnGenerator;

const functionsCallReturnGenerator = (
  block: any,
  generator: any
): [string, number] => {
  const functionName = block.getFieldValue("FUNC_NAME");

  // Collect arguments
  const args: string[] = [];

  // With the new custom mutator, all parameters use PARAM_n pattern
  // The paramCount in extraState tells us how many parameters we have
  const paramCount = block.extraState?.paramCount || block.paramCount_ || 0;

  // Get parameter information from data or block properties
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
      args.push("None");
    }
    // Skip optional params without values (they'll use their defaults)
  }

  const code = `${functionName}(${args.join(", ")})`;
  return [code, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["functions_callreturn"] = functionsCallReturnGenerator;

const classMethodsCallReturnGenerator = (
  block: any,
  generator: any
): [string, number] => {
  const functionName = block.getFieldValue("FUNC_NAME");

  // Collect arguments
  const args: string[] = [];

  // With the new custom mutator, all parameters use PARAM_n pattern
  // The paramCount in extraState tells us how many parameters we have
  const paramCount = block.extraState?.paramCount || block.paramCount_ || 0;

  // Get parameter information from data or block properties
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
      args.push("None");
    }
    // Skip optional params without values (they'll use their defaults)
  }

  const code = `self.${functionName}(${args.join(", ")})`;
  return [code, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["class_methods_callreturn"] =
  classMethodsCallReturnGenerator;

const objectMethodsCallNoReturnGenerator = (
  block: any,
  generator: any
): string => {
  const objectName =
    generator.valueToCode(block, "OBJECT_NAME", generator.ORDER_ATOMIC) || "";
  const functionName = block.getFieldValue("FUNC_NAME");

  // Collect arguments
  const args: string[] = [];

  // With the new custom mutator, all parameters use PARAM_n pattern
  // The paramCount in extraState tells us how many parameters we have
  const paramCount = block.extraState?.paramCount || block.paramCount_ || 0;

  // Get parameter information from data or block properties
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
      args.push("None");
    }
    // Skip optional params without values (they'll use their defaults)
  }

  const code = `${objectName}.${functionName}(${args.join(", ")})`;

  // Statement blocks in Blockly Python generator should return code with newline
  // This follows the pattern used by built-in Python blocks
  return code + "\n";
};

pythonGenerator.forBlock["object_methods_callnoreturn"] =
  objectMethodsCallNoReturnGenerator;

const objectMethodsCallReturnGenerator = (
  block: any,
  generator: any
): [string, number] => {
  const objectName =
    generator.valueToCode(block, "OBJECT_NAME", generator.ORDER_ATOMIC) || "";
  const functionName = block.getFieldValue("FUNC_NAME");

  // Collect arguments
  const args: string[] = [];

  // With the new custom mutator, all parameters use PARAM_n pattern
  // The paramCount in extraState tells us how many parameters we have
  const paramCount = block.extraState?.paramCount || block.paramCount_ || 0;

  // Get parameter information from data or block properties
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
      args.push("None");
    }
    // Skip optional params without values (they'll use their defaults)
  }

  const code = `${objectName}.${functionName}(${args.join(", ")})`;
  return [code, generator.ORDER_ATOMIC];
};

pythonGenerator.forBlock["object_methods_callreturn"] =
  objectMethodsCallReturnGenerator;

/**
 * Python code generation for return_value block
 */
pythonGenerator.forBlock["return_value"] = (block: any, generator: any) => {
  const value = generator.valueToCode(block, "VALUE", generator.ORDER_ATOMIC);
  return `return ${value}`;
};

/**
 * Python code generation for return_novalue block
 */
pythonGenerator.forBlock["return_novalue"] = () => {
  return "return";
};
