/**
 * @fileoverview Module block definitions and registration utilities
 * This file handles the definition and registration of blocks loaded from the database
 */

import * as Blockly from "blockly/core";
import { pythonGenerator } from "blockly/python";

import { Block } from "@/lib/db/schema";
import { getBlockColor } from "@/lib/blockly/category-colors";


/**
 * Defines a single module block from database
 */
function defineModuleBlock(blk: Block): void {
  // Skip if already registered
  if (Blockly.Blocks[blk.blkType]) {
    return;
  }

  const blockDef: any = {
    type: blk.blkType,
    message0: blk.itemType === "method" ? "%1." : "",
    colour: getBlockColor(blk),
    tooltip: blk.description,
    helpUrl: "", // TODO: Add helpUrl from database
    mutator: "modules_call_params_mutator",
    inputsInline: true,
  };

  // Add object input for methods
  if (blk.itemType === "method") {
    blockDef.args0 = [
      {
        type: "input_value",
        name: "OBJECT",
      },
    ];
  }

  // Set output or statement connections
  if (blk.output) {
    blockDef.output = blk.output;
  } else {
    blockDef.previousStatement = null;
    blockDef.nextStatement = null;
  }

  // Define the block
  Blockly.common.defineBlocksWithJsonArray([blockDef]);

  // Set block data
  Blockly.Blocks[blk.blkType].data = {
    name: blk.name,
    params: blk.params,
    optional_params: blk.optionalParams,
    py_import: blk.pyImport,
    import_alias: blk.importAlias,
    item_type: blk.itemType,
  };
}

/**
 * Generates Python code for a module block
 */
function generateModuleBlockCode(blk: Block): void {
  // Skip if already has a generator
  if (pythonGenerator.forBlock[blk.blkType]) {
    return;
  }

  if (
    !blk.itemType ||
    !["class", "method", "function"].includes(blk.itemType)
  ) {
    return;
  }

  pythonGenerator.forBlock[blk.blkType] = (block: any, generator: any) => {
    // Use display name if available, otherwise use the block's name
    const functionName = block.displayName_ || blk.name;

    // Check if this is a class block used as a super class (without parentheses)
    if (blk.itemType === "class" && block.isSuperClass_) {
      // Return just the class name without parentheses for super class usage
      return blk.output ? [functionName, 0] : functionName;
    }

    let code =
      blk.itemType === "method"
        ? generator.valueToCode(block, "OBJECT", 0) + "." + functionName + "("
        : functionName + "(";

    let paramCount = 0;

    // Handle required parameters
    if (block.data.params && block.data.params.length > 0) {
      block.data.params.forEach((param: any) => {
        // Handle special case for *args
        if (param == "*") {
          // Check flexParamCount in extraState for flex params
          const flexParamCount =
            block.extraState?.flexParamCount || block.flexParamCount_ || 0;
          if (flexParamCount > 0) {
            // Generate code for each flex param input
            const flexParamCodes = [];
            for (let i = 0; i < flexParamCount; i++) {
              const flexCode = generator.valueToCode(
                block,
                `PARAM_FLEX_${i}`,
                0
              );
              if (flexCode) {
                flexParamCodes.push(flexCode);
              }
            }
            // Join all flex param codes with commas
            if (flexParamCodes.length > 0) {
              if (paramCount > 0) {
                code += ", ";
              }
              code += flexParamCodes.join(", ");
              paramCount += flexParamCodes.length;
            }
          }
          // If no flex params, don't add anything for '*'
        } else {
          // Regular parameter handling
          if (paramCount > 0) {
            code += ", ";
          }
          const param_code = generator.valueToCode(block, param, 0);
          code += param_code;
          paramCount++;
        }
      });
    }

    // Handle optional parameters
    if (block.data.optional_params && block.data.optional_params.length > 0) {
      // Get the paramInputs array from the block's mutation state
      const paramInputs = block.paramInputs_ || [];

      block.data.optional_params.forEach((param: any, index: number) => {
        let param_val;

        // Check if this parameter index is in the paramInputs array
        // If it is, use valueToCode for input, otherwise use getFieldValue for field
        if (paramInputs.includes(index)) {
          // This parameter has been switched to a value input
          // Use PARAM_ prefix to match the input name created by the mutator
          param_val = generator.valueToCode(block, `PARAM_${param.name}`, 0);
        } else {
          // This parameter is still a field
          param_val = block.getFieldValue(param.name);
          if (param_val) {
            // Convert boolean values for Python
            if (param_val == "TRUE") {
              param_val = "True";
            } else if (param_val == "FALSE") {
              param_val = "False";
            } else if (typeof param_val === "string") {
              // Check if this looks like a string literal that needs escaping
              // If it's already quoted, we need to escape special characters inside
              const singleQuoteMatch = param_val.match(/^'([\s\S]*)'$/);
              const doubleQuoteMatch = param_val.match(/^"([\s\S]*)"$/);

              if (singleQuoteMatch) {
                // Single quoted string - escape special characters
                const content = singleQuoteMatch[1]
                  .replace(/\\/g, "\\\\")
                  .replace(/\n/g, "\\n")
                  .replace(/\r/g, "\\r")
                  .replace(/\t/g, "\\t")
                  .replace(/'/g, "\\'");
                param_val = `'${content}'`;
              } else if (doubleQuoteMatch) {
                // Double quoted string - escape special characters
                const content = doubleQuoteMatch[1]
                  .replace(/\\/g, "\\\\")
                  .replace(/\n/g, "\\n")
                  .replace(/\r/g, "\\r")
                  .replace(/\t/g, "\\t")
                  .replace(/"/g, '\\"');
                param_val = `"${content}"`;
              }
              // If not quoted, leave as is (could be a variable name or number)
            }
          }
        }

        if (param_val) {
          if (paramCount > 0) {
            code += ", ";
          }
          code += param.name + "=" + param_val;
          paramCount++;
        }
      });
    }

    // For output blocks (value blocks), never add newline
    if (blk.output) {
      return [code + ")", generator.ORDER_ATOMIC];
    } else {
      // For statement blocks, always add newline
      // The Blockly Python generator expects statement blocks to include their own newlines
      return code + ")\n";
    }
  };
}

/**
 * Registers a module block from database
 * @param blk Module block from database
 */
export function registerModuleBlock(blk: Block): void {
  defineModuleBlock(blk);
  generateModuleBlockCode(blk);
}
