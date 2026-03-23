/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Interface for making objects blockboxable.
 * @author Based on backpackable by cesarades@google.com (Cesar Ades)
 */

import * as Blockly from 'blockly/core';

/**
 * Type guard that checks if an object fulfills the blockboxable interface.
 *
 * @param obj Any object to check
 * @returns Whether the object can be stored in the blockbox.
 */
export function isBlockboxable(obj: object): obj is Blockboxable {
  return (obj as Blockboxable).toFlyoutInfo !== undefined;
}

/**
 * The interface for an object that can be stored in the blockbox. This can
 * include blocks, bubble types, or other objects related to a BlockSvg that
 * should be copied to the blockbox together.
 */
export interface Blockboxable {
  /**
   * Converts the object to a FlyoutItemInfo array that can be displayed
   * in a flyout. Each item may be a new block, button, label, separator, or
   * other custom item.
   *
   * @returns FlyoutItemInfo list to be shown in the flyout, or an empty list
   *     if the blockbox plugin should add nothing to the flyout.
   */
  toFlyoutInfo(): Blockly.utils.toolbox.FlyoutItemInfo[];
}