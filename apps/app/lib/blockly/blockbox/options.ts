/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Options for the blockbox plugin.
 * @author Based on backpack options by kozbial@google.com (Monica Kozbial)
 */

/**
 * Blockbox options interface.
 */
export interface BlockboxOptions {
  /**
   * Whether the blockbox contains a different image when it contains blocks.
   * Defaults to false.
   */
  useFilledBlockboxImage?: boolean;

  /**
   * The context menu options. Defaults to undefined.
   */
  contextMenu?: BlockboxContextMenuOptions;

  /**
   * Whether to allow the blockbox to be opened when it is empty. Defaults
   * to true.
   */
  allowEmptyBlockboxOpen?: boolean;

  /**
   * Whether to skip registration of the blockbox serializer. This is useful
   * if you want to register the serializer yourself. Defaults to false.
   */
  skipSerializerRegistration?: boolean;
}

/**
 * Blockbox context menu options interface.
 */
export interface BlockboxContextMenuOptions {
  /**
   * Whether to show an 'Empty' option for emptying the blockbox.
   * Defaults to false.
   */
  emptyBlockbox?: boolean;

  /**
   * Whether to show a 'Remove from blockbox' option for removing a block from
   * the blockbox. Defaults to false.
   */
  removeFromBlockbox?: boolean;

  /**
   * Whether to show a 'Copy to blockbox' option for copying a block to the
   * blockbox. Defaults to false.
   */
  copyToBlockbox?: boolean;

  /**
   * Whether to show a 'Copy all to blockbox' option for copying all blocks
   * from the workspace to the blockbox. Defaults to false.
   */
  copyAllToBlockbox?: boolean;

  /**
   * Whether to show a 'Paste all to blockbox' option for pasting all
   * blocks from the blockbox to the workspace. Defaults to false.
   */
  pasteAllToBlockbox?: boolean;

  /**
   * Whether to disable precondition checks for the context menu items.
   * If true, the context menu options will always be enabled.
   * Defaults to false.
   */
  disablePreconditionChecks?: boolean;
}

/**
 * Returns a blockbox options object with the specified options or default
 * values if not specified.
 *
 * @param options The blockbox options.
 * @returns Blockbox options object.
 */
export function parseOptions(options?: BlockboxOptions): BlockboxOptions {
  const defaults: BlockboxOptions = {
    useFilledBlockboxImage: false,
    allowEmptyBlockboxOpen: true,
    skipSerializerRegistration: false,
  };

  if (!options) {
    return defaults;
  }

  return {
    useFilledBlockboxImage:
      options.useFilledBlockboxImage ?? defaults.useFilledBlockboxImage,
    contextMenu: options.contextMenu,
    allowEmptyBlockboxOpen:
      options.allowEmptyBlockboxOpen ?? defaults.allowEmptyBlockboxOpen,
    skipSerializerRegistration:
      options.skipSerializerRegistration ??
      defaults.skipSerializerRegistration,
  };
}