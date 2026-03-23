/**
 * @license
 * Copyright 2025 AIBEE Project
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from 'blockly/core';

/**
 * Returns the extra state of the given block (either as XML or a JSO, depending
 * on the block's definition).
 * @param block The block to get the extra state of.
 * @returns A stringified version of the extra state of the given block.
 */
export function getExtraBlockState(block: Blockly.BlockSvg): string {
  // TODO: This is a dupe of the BlockChange.getExtraBlockState code, do we
  //    want to make that public?
  if ((block as any).saveExtraState) {
    const state = (block as any).saveExtraState();
    return state ? JSON.stringify(state) : '';
  } else if ((block as any).mutationToDom) {
    const state = (block as any).mutationToDom();
    return state ? Blockly.Xml.domToText(state) : '';
  }
  return '';
}