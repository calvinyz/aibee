/**
 * @license
 * Copyright 2024 AIBEE
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from "blockly/core";

/**
 * Simple extension for flex blocks that enables updating the MSG field
 * Much simpler than the previous approach - just updates a single serializable label field
 */
Blockly.Extensions.register('flex_msg_update', function(this: Blockly.Block) {

  /**
   * Updates the MSG field to display a new message
   * This is called when data.blk_message changes
   */
  (this as any).updateMessageField = function(newMessage: string) {
    const msgField = this.getField('MSG');
    if (msgField) {
      msgField.setValue(newMessage);
      // Blockly automatically handles re-rendering via the dirty flag system
      // No need to call render() manually!
    }
  };

});