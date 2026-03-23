/**
 * @license
 * Copyright 2024 AIBEE
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * A custom toolbox category that provides a search field and displays matching blocks
 * in its flyout.
 */
import * as Blockly from "blockly/core";
import { BlockFinder } from "./block_finder";
import type { Block } from "@/lib/db/schema";
import {
  registerBlocks,
  isBlockRegistered,
} from "@/lib/blockly/blocks/register";

/**
 * A toolbox category that provides a search field and displays matching blocks
 * in its flyout.
 */
export class SearchBlocksCategory extends Blockly.ToolboxCategory {
  private static readonly FOCUS_SEARCH_SHORTCUT = "focusBlockSearch";
  static readonly SEARCH_BLOCKS_CATEGORY_KIND = "searchBlocks";
  private searchField?: HTMLInputElement;
  private blockFinder = new BlockFinder();
  private debounceTimer?: NodeJS.Timeout;
  private blockMetadata: Map<string, Block> = new Map();

  /**
   * Initializes a SearchBlocksCategory.
   *
   * @param categoryDef The information needed to create a category in the
   *     toolbox.
   * @param parentToolbox The parent toolbox for the category.
   * @param opt_parent The parent category or null if the category does not have
   *     a parent.
   */
  constructor(
    categoryDef: Blockly.utils.toolbox.CategoryInfo,
    parentToolbox: Blockly.IToolbox,
    opt_parent?: Blockly.ICollapsibleToolboxItem
  ) {
    super(categoryDef, parentToolbox, opt_parent);
    this.initBlockFinder();
    this.registerShortcut();
  }

  /**
   * Initializes the search field toolbox category.
   *
   * @returns The <div> that will be displayed in the toolbox.
   */
  protected override createDom_(): HTMLDivElement {
    const dom = super.createDom_();

    // Ensure the main category element has proper spacing
    dom.style.marginBottom = "8px";
    dom.style.paddingBottom = "8px";

    // Create container for search field
    const searchContainer = document.createElement("div");
    searchContainer.style.display = "flex";
    searchContainer.style.alignItems = "center";
    searchContainer.style.padding = "8px 4px 12px 4px";
    searchContainer.style.minHeight = "40px";
    searchContainer.style.boxSizing = "border-box";

    // Create search field
    this.searchField = document.createElement("input");
    this.searchField.type = "search";
    this.searchField.placeholder = "Search blocks...";
    this.searchField.className = "blocklySearchField";
    this.searchField.style.flex = "1";
    this.searchField.style.padding = "4px 8px";
    this.searchField.style.borderRadius = "4px";
    this.searchField.style.border = "1px solid #ccc";
    this.searchField.style.fontSize = "12px";
    this.searchField.style.backgroundColor = "#fff";

    // Adjust margin based on RTL
    if (this.workspace_.RTL) {
      this.searchField.style.marginRight = "8px";
    } else {
      this.searchField.style.marginLeft = "8px";
    }

    // Add event listeners
    this.searchField.addEventListener("input", () => {
      this.handleSearchInput();
    });

    this.searchField.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        this.clearSearch();
        this.parentToolbox_.clearSelection();
        return true;
      } else if (event.key === "Enter") {
        event.preventDefault();
        this.performSearch();
      }
    });

    this.searchField.addEventListener("focus", () => {
      this.setSelected(true);
    });

    searchContainer.appendChild(this.searchField);
    this.rowContents_?.replaceChildren(searchContainer);

    return dom;
  }

  /**
   * Handles input events with debouncing.
   */
  private handleSearchInput() {
    // Clear previous timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // Set new timer for debounced search
    this.debounceTimer = setTimeout(() => {
      this.performSearch();
    }, 300); // 300ms debounce delay
  }

  /**
   * Returns the numerical position of this category in its parent toolbox.
   *
   * @returns The zero-based index of this category in its parent toolbox, or -1
   *    if it cannot be determined.
   */
  private getPosition(): number {
    const categories = this.workspace_.options.languageTree?.contents || [];
    for (let i = 0; i < categories.length; i++) {
      if (
        categories[i].kind === SearchBlocksCategory.SEARCH_BLOCKS_CATEGORY_KIND
      ) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Registers a shortcut for displaying the toolbox search category.
   * Uses Ctrl+F for focus on search.
   */
  private registerShortcut() {
    const shortcut = Blockly.ShortcutRegistry.registry.createSerializedKey(
      Blockly.utils.KeyCodes.F,
      [Blockly.utils.KeyCodes.CTRL]
    );

    Blockly.ShortcutRegistry.registry.register({
      name: SearchBlocksCategory.FOCUS_SEARCH_SHORTCUT,
      callback: () => {
        const position = this.getPosition();
        if (position < 0) return false;

        this.parentToolbox_.selectItemByPosition(position);
        this.searchField?.focus();
        return true;
      },
      keyCodes: [shortcut],
    });
  }

  /**
   * Returns a list of block types that are present in the toolbox definition.
   *
   * @param schema A toolbox item definition.
   * @param allBlocks The set of all available blocks encountered so far.
   */
  private getAvailableBlocks(
    schema: Blockly.utils.toolbox.ToolboxItemInfo,
    allBlocks: Set<string>
  ) {
    if ("contents" in schema) {
      schema.contents.forEach((contents) => {
        this.getAvailableBlocks(contents, allBlocks);
      });
    } else if (schema.kind.toLowerCase() === "block") {
      if ("type" in schema && schema.type) {
        allBlocks.add(schema.type);
      }
    }
  }

  /**
   * Builds the BlockFinder index based on ALL blocks from the database.
   * Stores block metadata for lazy initialization on search.
   */
  private async initBlockFinder() {
    try {
      // Fetch ALL blocks from the database
      const response = await fetch('/api/blocks?premiumLevel=0');
      if (!response.ok) {
        throw new Error('Failed to fetch blocks');
      }
      const data = await response.json();
      const allBlocks: Block[] = data.blocks || [];

      // Store block metadata WITHOUT initializing blocks yet (performance optimization)
      // Blocks will be initialized on-demand when they appear in search results
      this.blockMetadata.clear();

      // Extract block types for indexing (for search only)
      const blockTypes = allBlocks.map((blk) => blk.blkType);

      // Index all block types for search functionality
      this.blockFinder.indexBlocks(blockTypes);
    } catch (error) {
      console.error("Error fetching blocks for search index:", error);

      // Fallback to using only toolbox blocks if database fetch fails
      const availableBlocks = new Set<string>();
      this.workspace_.options.languageTree?.contents?.forEach((item) =>
        this.getAvailableBlocks(item, availableBlocks)
      );
      this.blockFinder.indexBlocks([...availableBlocks]);
    }
  }

  /**
   * Handles a click on this toolbox category.
   *
   * @param e The click event.
   */
  override onClick(e: Event) {
    super.onClick(e);
    e.preventDefault();
    e.stopPropagation();
    this.setSelected(this.parentToolbox_.getSelectedItem() === this);
  }

  /**
   * Handles changes in the selection state of this category.
   *
   * @param isSelected Whether or not the category is now selected.
   */
  override setSelected(isSelected: boolean) {
    super.setSelected(isSelected);
    if (!this.searchField) return;

    if (isSelected) {
      this.searchField.focus();
      this.performSearch();
    } else {
      // Don't clear on deselect to preserve search state
      this.searchField.blur();
    }
  }

  /**
   * Clears the search field and results.
   */
  private clearSearch() {
    if (this.searchField) {
      this.searchField.value = "";
      this.performSearch();
    }
  }

  /**
   * Performs the search and updates the flyout.
   * Lazy-initializes blocks that appear in search results.
   */
  private performSearch() {
    const query = this.searchField?.value || "";

    if (query.trim().length === 0) {
      // Show helper text when no query
      this.flyoutItems_ = [
        // {
        //   kind: "label",
        //   text: "Enter text to search for blocks",
        // },
      ];
    } else {
      // Find matching blocks
      const matchingBlocks = this.blockFinder.findMatchingBlockTypes(query);

      if (matchingBlocks.length > 0) {
        // Lazy-initialize only the blocks that appear in search results
        // This prevents loading all 65,419+ blocks at once
        const blocksToInitialize: Block[] = [];

        matchingBlocks.forEach((blockType) => {
          // Check if block is already registered
          if (!isBlockRegistered(blockType)) {
            // Get block metadata and queue for initialization
            const blockData = this.blockMetadata.get(blockType);
            if (blockData) {
              blocksToInitialize.push(blockData);
            }
          }
        });

        // Initialize only the unregistered blocks (performance optimization)
        if (blocksToInitialize.length > 0) {
          registerBlocks(blocksToInitialize);
        }

        this.flyoutItems_ = matchingBlocks.map((blockType) => ({
          kind: "block",
          type: blockType,
        }));

        // Add result count label at the top
        this.flyoutItems_.unshift({
          kind: "label",
          text: `Found ${matchingBlocks.length} block${
            matchingBlocks.length === 1 ? "" : "s"
          }`,
        });
      } else {
        // No matches found
        this.flyoutItems_ = [
          {
            kind: "label",
            text:
              query.length < 2
                ? "Type at least 2 characters to search"
                : `No blocks found for "${query}"`,
          },
        ];
      }
    }

    // Refresh the flyout display
    this.parentToolbox_.refreshSelection();
  }

  /**
   * Re-indexes blocks when the toolbox changes.
   */
  async refreshBlocks() {
    this.blockFinder.clearIndex();
    await this.initBlockFinder();
  }

  /**
   * Disposes of this category.
   */
  override dispose() {
    super.dispose();

    // Clear debounce timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // Unregister shortcut
    Blockly.ShortcutRegistry.registry.unregister(
      SearchBlocksCategory.FOCUS_SEARCH_SHORTCUT
    );
  }
}

// Register the category with Blockly
Blockly.registry.register(
  Blockly.registry.Type.TOOLBOX_ITEM,
  SearchBlocksCategory.SEARCH_BLOCKS_CATEGORY_KIND,
  SearchBlocksCategory
);
