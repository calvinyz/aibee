/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Helper and utility methods for the blockbox plugin.
 * @author Based on backpack_helpers by kozbial@google.com (Monica Kozbial)
 */

import './msg';

import * as Blockly from 'blockly/core';

import {Blockbox} from './blockbox';
import {BlockboxContextMenuOptions} from './options';

/**
 * Registers a context menu option to empty the blockbox when right-clicked.
 *
 * @param workspace The workspace to register the context menu option on.
 */
function registerEmptyBlockbox(workspace: Blockly.WorkspaceSvg) {
  const prevConfigureContextMenu = workspace.configureContextMenu;
  workspace.configureContextMenu = (menuOptions, e: Event) => {
    const blockbox = workspace
      .getComponentManager()
      .getComponent('blockbox') as Blockbox;
    const blockboxClientRect = blockbox && blockbox.getClientRect();
    if (e instanceof PointerEvent && blockboxClientRect) {
      if (!blockbox || !blockboxClientRect.contains(e.clientX, e.clientY)) {
        prevConfigureContextMenu &&
          prevConfigureContextMenu.call(null, menuOptions, e);
        return;
      }
    }
    menuOptions.length = 0;
    const blockboxOptions = {
      text: Blockly.Msg['EMPTY_BLOCKBOX'],
      enabled: !!blockbox.getCount(),
      callback: function () {
        blockbox.empty();
      },
      scope: {
        workspace,
      },
      weight: 0,
    };
    menuOptions.push(blockboxOptions);
  };
}

/**
 * Registers a context menu option to remove a block from a blockbox flyout.
 */
function registerRemoveFromBlockbox() {
  if (Blockly.ContextMenuRegistry.registry.getItem('remove_from_blockbox')) {
    return;
  }
  const removeFromBlockbox = {
    displayText: Blockly.Msg['REMOVE_FROM_BLOCKBOX'],
    preconditionFn: function (scope: Blockly.ContextMenuRegistry.Scope) {
      if (!scope.block) return 'hidden';
      const ws = scope.block.workspace;
      if (ws.isFlyout && ws.targetWorkspace) {
        const blockbox = ws.targetWorkspace
          .getComponentManager()
          .getComponent('blockbox') as Blockbox;
        const blockboxFlyout = blockbox && blockbox.getFlyout();
        if (
          blockbox &&
          blockboxFlyout &&
          blockboxFlyout.getWorkspace().id === ws.id
        ) {
          return 'enabled';
        }
      }
      return 'hidden';
    },
    callback: function (scope: Blockly.ContextMenuRegistry.Scope) {
      if (!scope.block || !scope.block.workspace.targetWorkspace) return;
      const blockbox = scope.block.workspace.targetWorkspace
        .getComponentManager()
        .getComponent('blockbox') as Blockbox;
      blockbox.removeBlock(scope.block);
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    id: 'remove_from_blockbox',
    // Use a larger weight to push the option lower on the context menu.
    weight: 200,
  };
  Blockly.ContextMenuRegistry.registry.register(removeFromBlockbox);
}

/**
 * Registers context menu options for adding a block to the blockbox.
 *
 * @param disablePreconditionContainsCheck Whether to disable the
 *   precondition check for whether the blockbox contains the block.
 */
function registerCopyToBlockbox(disablePreconditionContainsCheck: boolean) {
  if (Blockly.ContextMenuRegistry.registry.getItem('copy_to_blockbox')) {
    return;
  }
  const copyToBlockbox = {
    displayText: function (scope: Blockly.ContextMenuRegistry.Scope) {
      if (!scope.block) {
        return '';
      }
      const blockbox = scope.block.workspace
        .getComponentManager()
        .getComponent('blockbox') as Blockbox;
      const blockboxCount = blockbox.getCount();
      return `${Blockly.Msg['COPY_TO_BLOCKBOX']} (${blockboxCount})`;
    },
    preconditionFn: function (scope: Blockly.ContextMenuRegistry.Scope) {
      if (!scope.block) return 'hidden';
      const ws = scope.block.workspace;
      if (!ws.isFlyout) {
        const blockbox = ws
          .getComponentManager()
          .getComponent('blockbox') as Blockbox;
        if (blockbox) {
          if (disablePreconditionContainsCheck) {
            return 'enabled';
          }
          return blockbox.containsBlock(scope.block) ? 'disabled' : 'enabled';
        }
      }
      return 'hidden';
    },
    callback: function (scope: Blockly.ContextMenuRegistry.Scope) {
      if (!scope.block) return;
      const blockbox = scope.block.workspace
        .getComponentManager()
        .getComponent('blockbox') as Blockbox;
      blockbox.addBlock(scope.block);
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    id: 'copy_to_blockbox',
    // Use a larger weight to push the option lower on the context menu.
    weight: 200,
  };
  Blockly.ContextMenuRegistry.registry.register(copyToBlockbox);
}

/**
 * Registers context menu options for copying all blocks from the workspace to
 * the blockbox.
 */
function registerCopyAllBlockbox() {
  if (Blockly.ContextMenuRegistry.registry.getItem('copy_all_to_blockbox')) {
    return;
  }
  const copyAllToBlockbox = {
    displayText: Blockly.Msg['COPY_ALL_TO_BLOCKBOX'],
    preconditionFn: function (scope: Blockly.ContextMenuRegistry.Scope) {
      const ws = scope.workspace;
      if (ws && !ws.isFlyout) {
        const blockbox = ws.getComponentManager().getComponent('blockbox');
        if (blockbox) {
          return 'enabled';
        }
      }
      return 'hidden';
    },
    callback: function (scope: Blockly.ContextMenuRegistry.Scope) {
      const ws = scope.workspace;
      if (!ws) return;
      const blockbox = ws
        .getComponentManager()
        .getComponent('blockbox') as Blockbox;
      blockbox.addBlocks(ws.getTopBlocks(true));
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE,
    id: 'copy_all_to_blockbox',
    // Use a larger weight to push the option lower on the context menu.
    weight: 200,
  };
  Blockly.ContextMenuRegistry.registry.register(copyAllToBlockbox);
}

/**
 * Registers context menu options for pasting all blocks from the blockbox to
 * the workspace.
 */
function registerPasteAllBlockbox() {
  if (Blockly.ContextMenuRegistry.registry.getItem('paste_all_from_blockbox')) {
    return;
  }
  const pasteAllFromBlockbox = {
    displayText: function (scope: Blockly.ContextMenuRegistry.Scope) {
      if (!scope.workspace) {
        return '';
      }
      const blockbox = scope.workspace
        .getComponentManager()
        .getComponent('blockbox') as Blockbox;
      const blockboxCount = blockbox.getCount();
      return `${Blockly.Msg['PASTE_ALL_FROM_BLOCKBOX']} (${blockboxCount})`;
    },
    preconditionFn: function (scope: Blockly.ContextMenuRegistry.Scope) {
      const ws = scope.workspace;
      if (ws && !ws.isFlyout) {
        const blockbox = ws.getComponentManager().getComponent('blockbox');
        if (blockbox) {
          return 'enabled';
        }
      }
      return 'hidden';
    },
    callback: function (scope: Blockly.ContextMenuRegistry.Scope) {
      const ws = scope.workspace;
      if (!ws) return;
      const blockbox = ws
        .getComponentManager()
        .getComponent('blockbox') as Blockbox;
      const contents = blockbox.getContents();
      contents.forEach((blockText) => {
        const block = Blockly.serialization.blocks.append(
          JSON.parse(blockText),
          ws,
        ) as Blockly.BlockSvg;
        block.scheduleSnapAndBump();
      });
    },
    scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE,
    id: 'paste_all_from_blockbox',
    // Use a larger weight to push the option lower on the context menu.
    weight: 200,
  };
  Blockly.ContextMenuRegistry.registry.register(pasteAllFromBlockbox);
}

/**
 * Register all context menu options.
 *
 * @param contextMenuOptions The blockbox context menu options.
 * @param workspace The workspace to register the context menu options.
 */
export function registerBlockboxContextMenus(
  contextMenuOptions: BlockboxContextMenuOptions,
  workspace: Blockly.WorkspaceSvg,
) {
  if (contextMenuOptions.emptyBlockbox) {
    registerEmptyBlockbox(workspace);
  }
  if (contextMenuOptions.removeFromBlockbox) {
    registerRemoveFromBlockbox();
  }
  if (contextMenuOptions.copyToBlockbox) {
    registerCopyToBlockbox(
      contextMenuOptions.disablePreconditionChecks ?? false,
    );
  }
  if (contextMenuOptions.copyAllToBlockbox) {
    registerCopyAllBlockbox();
  }
  if (contextMenuOptions.pasteAllToBlockbox) {
    registerPasteAllBlockbox();
  }
}