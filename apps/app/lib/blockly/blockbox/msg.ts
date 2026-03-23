/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Adds messages for the blockbox plugin.
 * @author Based on backpack msg by kozbial@google.com (Monica Kozbial)
 */

import * as Blockly from 'blockly/core';

/**
 * Set the blockbox messages.
 * For use in the msg files.
 */
function setMsg() {
  const messages: {[key: string]: string} = {
    EMPTY_BLOCKBOX: 'Empty Blockbox',
    REMOVE_FROM_BLOCKBOX: 'Remove from Blockbox',
    COPY_TO_BLOCKBOX: 'Copy to Blockbox',
    COPY_ALL_TO_BLOCKBOX: 'Copy All to Blockbox',
    PASTE_ALL_FROM_BLOCKBOX: 'Paste All from Blockbox',
  };

  for (const key in messages) {
    Blockly.Msg[key] = messages[key];
  }
}

setMsg();