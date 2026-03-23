import * as Blockly from "blockly/core";

// Import mutator registration functions directly
import { registerFunctionsParamsDefMutator } from "../mutator/func_def_params_mutator";
import { registerModulesCallParamsMutator } from "../mutator/mdl_call_params_mutator";
import { registerFuncCallParamsMutator } from "../mutator/func_call_params_mutator";
import { registerFStringMutator } from "../mutator/f_string_mutator";
import { registerClsDefMethodsMutator } from "../mutator/cls_def_methods_mutator";
import { registerFileMutator } from "../mutator/file_mutator";
import { registerDictItemMutator } from "../mutator/dict_item_mutator";
import { registerListItemMutator } from "../mutator/list_item_mutator";
import { registerTuplesElementMutator } from "../mutator/tuples_element_mutator";

// Import standard block definitions
import { functionsBlocks } from "./functions";
import { classesBlocks } from "./classes";
import { tuplesBlocks } from "./tuples";
import { extraBlocks } from "./extra";
import { listsBlocks } from "./lists";
import { loopsBlocks } from "./loops";
import { filesBlocks } from "./files";

import { registerModuleBlock } from "./module_blocks";
import { registerFlexBlock } from "./flex_blocks";

import { Block } from "@/lib/db/schema";

// Track which blocks have been registered to prevent duplicates
const registeredBlocks = new Set<string>();

// Track which extensions have been registered
const registeredExtensions = new Set<string>();

/**
 * Registers extensions if they haven't been registered yet
 */
export function registerCustomExtensions() {
  const extensionsToRegister = [
    {
      name: "functions_def_params_mutator",
      register: registerFunctionsParamsDefMutator,
    },
    {
      name: "modules_call_params_mutator",
      register: registerModulesCallParamsMutator,
    },
    {
      name: "functions_call_params_mutator",
      register: registerFuncCallParamsMutator,
    },
    { name: "f_string_mutator", register: registerFStringMutator },
    { name: "cls_def_methods_mutator", register: registerClsDefMethodsMutator },
    { name: "file_mutator", register: registerFileMutator },
    { name: "dict_item_mutator", register: registerDictItemMutator },
    { name: "list_item_mutator", register: registerListItemMutator },
    { name: "tuples_element_mutator", register: registerTuplesElementMutator },
  ];

  extensionsToRegister.forEach(({ name, register }) => {
    if (
      !registeredExtensions.has(name) &&
      !Blockly.Extensions.isRegistered(name)
    ) {
      register();
      registeredExtensions.add(name);
    }
  });
}

/**
 * Registers standard blocks (functions, classes, tuples, extra)
 * These are the built-in blocks that are always available
 */
export function registerCustomBlocks(): void {
  // Register blocks only if they don't exist
  if (!Blockly.Blocks["functions_defnoreturn"]) {
    Blockly.common.defineBlocksWithJsonArray(functionsBlocks);
  }

  if (!Blockly.Blocks["classes_def"]) {
    Blockly.common.defineBlocksWithJsonArray(classesBlocks);
  }

  if (!Blockly.Blocks["tuples_get"]) {
    Blockly.common.defineBlocksWithJsonArray(tuplesBlocks);
  }

  if (!Blockly.Blocks["with"]) {
    Blockly.common.defineBlocksWithJsonArray(extraBlocks);
  }

  if (!Blockly.Blocks["lists_item_get"]) {
    Blockly.common.defineBlocksWithJsonArray(listsBlocks);
  }

  if (!Blockly.Blocks["controls_forEach_varInput"]) {
    Blockly.common.defineBlocksWithJsonArray(loopsBlocks);
  }

  if (!Blockly.Blocks["file"]) {
    Blockly.common.defineBlocksWithJsonArray(filesBlocks);
  }
}

/**
 * Registers all module blocks from database
 * @param blocks Array of blocks from database
 */
export function registerBlocks(blocks: Block[]): void {
  // Define and register each block
  // Note: Extensions should already be registered by initializeBlocks()
  blocks.forEach((blk) => {
    if (registeredBlocks.has(blk.blkType) || Blockly.Blocks[blk.blkType]) {
      return;
    }
    if (blk.itemType === "flex") {
      registerFlexBlock(blk);
    } else {
      registerModuleBlock(blk);
    }
    registeredBlocks.add(blk.blkType);
  });
}

/**
 * Gets the list of registered module blocks
 */
export function getRegisteredModuleBlocks(): string[] {
  return Array.from(registeredBlocks);
}

/**
 * Checks if a block type is already registered
 */
export function isBlockRegistered(blockType: string): boolean {
  return registeredBlocks.has(blockType) || !!Blockly.Blocks[blockType];
}

/**
 * Initialize all blocks and extensions
 * This is the main entry point for block registration
 */
export function initializeBlocks(databaseBlocks: Block[]): void {
  // Register all required extensions first
  registerCustomExtensions();

  // Register standard blocks
  registerCustomBlocks();

  // Register module blocks from database
  registerBlocks(databaseBlocks);
}
