/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Events fired by the blockbox plugin.
 * @author Based on ui_events by kozbial@google.com (Monica Kozbial)
 */

import * as Blockly from 'blockly/core';

/**
 * Notifies listeners when the blockbox contents change.
 */
export class BlockboxChange extends Blockly.Events.UiBase {
  /**
   * Type of this event.
   */
  static readonly TYPE = 'blockbox_change';

  /**
   * Constructs a BlockboxChange event.
   *
   * @param workspaceId The workspace identifier for this event.
   */
  constructor(workspaceId: string) {
    super(workspaceId);
    this.type = BlockboxChange.TYPE;
  }
}

/**
 * Notifies listeners when the blockbox is opened or closed.
 */
export class BlockboxOpen extends Blockly.Events.UiBase {
  /**
   * Type of this event.
   */
  static readonly TYPE = 'blockbox_open';

  /**
   * Constructs a BlockboxOpen event.
   *
   * @param isOpen Whether the blockbox flyout is opening (false if closing).
   * @param workspaceId The workspace identifier for this event.
   */
  constructor(
    public isOpen: boolean,
    workspaceId: string,
  ) {
    super(workspaceId);
    this.type = BlockboxOpen.TYPE;
  }
}

Blockly.registry.register(
  Blockly.registry.Type.EVENT,
  BlockboxChange.TYPE,
  BlockboxChange,
);
Blockly.registry.register(
  Blockly.registry.Type.EVENT,
  BlockboxOpen.TYPE,
  BlockboxOpen,
);