/**
 * @license
 * Copyright 2024 AIBEE
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from "blockly/core";

/**
 * A class that provides methods for indexing and searching blocks.
 * Similar to BlockSearcher but with optimized search capabilities.
 */
export class BlockFinder {
  private trigramsToBlocks = new Map<string, Set<string>>();
  private blockTypeToText = new Map<string, Set<string>>();

  /**
   * Populates the cached map of trigrams to the blocks they correspond to.
   * This method must be called before findMatchingBlockTypes().
   *
   * Performance optimized: indexes block type names without creating blocks
   * for unregistered types, avoiding thousands of errors.
   *
   * @param blockTypes A list of block types to index.
   */
  indexBlocks(blockTypes: string[]) {
    const blockCreationWorkspace = new Blockly.Workspace();

    blockTypes.forEach((blockType) => {
      // Store all text associated with this block
      const blockTexts = new Set<string>();

      // Index the block type itself in multiple formats
      // This works even if the block isn't registered yet
      this.indexBlockText(blockType, blockType);
      blockTexts.add(blockType.toLowerCase());

      // Also index with underscores replaced by spaces
      const cleanBlockType = blockType.replaceAll("_", " ");
      this.indexBlockText(cleanBlockType, blockType);
      blockTexts.add(cleanBlockType.toLowerCase());

      // Also index with hyphens replaced by spaces
      const hyphenlessBlockType = blockType.replaceAll("-", " ");
      this.indexBlockText(hyphenlessBlockType, blockType);
      blockTexts.add(hyphenlessBlockType.toLowerCase());

      // Index each part of hyphenated names separately (e.g., "torchvision-datasets-FashionMNIST")
      const parts = blockType.split(/[-_]/);
      parts.forEach((part) => {
        if (part) {
          this.indexBlockText(part, blockType);
          blockTexts.add(part.toLowerCase());

          // Also add variations without case changes for compound words
          // e.g., "FashionMNIST" -> "fashionmnist"
          const partLowerFlat = part.toLowerCase();
          this.indexBlockText(partLowerFlat, blockType);
          blockTexts.add(partLowerFlat);

          // Split camelCase and PascalCase into separate words
          const camelParts = part.match(/[A-Z]?[a-z]+|[A-Z]+(?=[A-Z][a-z]|\b)/g);
          if (camelParts) {
            const joined = camelParts.join('').toLowerCase();
            this.indexBlockText(joined, blockType);
            blockTexts.add(joined);

            // Also index each camelCase part separately
            camelParts.forEach(camelPart => {
              const camelPartLower = camelPart.toLowerCase();
              this.indexBlockText(camelPartLower, blockType);
              blockTexts.add(camelPartLower);
            });
          }
        }
      });

      // Only attempt to create block for deep indexing if it's already registered
      // This prevents thousands of "Failed to index" errors for lazy-loaded blocks
      const isRegistered = Blockly.Blocks[blockType] !== undefined;

      if (isRegistered) {
        try {
          const block = blockCreationWorkspace.newBlock(blockType);

          // Index all fields and their text
          block.inputList.forEach((input) => {
            input.fieldRow.forEach((field) => {
              const fieldText = field.getText();
              if (fieldText) {
                this.indexBlockText(fieldText, blockType);
                blockTexts.add(fieldText.toLowerCase());
              }

              // Index dropdown options if present
              this.indexDropdownOptions(field, blockType, blockTexts);
            });
          });

          // Index tooltip if available
          const tooltip = block.getTooltip();
          if (tooltip && typeof tooltip === "string") {
            this.indexBlockText(tooltip, blockType);
            blockTexts.add(tooltip.toLowerCase());
          }

          // Try to get helpUrl from the block (it might be a property, not a method)
          const blockAny = block as any;
          if (blockAny.helpUrl && typeof blockAny.helpUrl === "string") {
            // Extract meaningful parts from the URL (e.g., the last segment)
            const urlParts = blockAny.helpUrl
              .split("/")
              .pop()
              ?.replace(/[._-]/g, " ");
            if (urlParts) {
              this.indexBlockText(urlParts, blockType);
              blockTexts.add(urlParts.toLowerCase());
            }
          }

          // Also check for data property which might contain additional searchable info
          if (blockAny.data) {
            // Check for common data properties that might contain searchable text
            const dataFields = ["description", "name", "title", "label", "text"];
            dataFields.forEach((field) => {
              if (
                blockAny.data[field] &&
                typeof blockAny.data[field] === "string"
              ) {
                this.indexBlockText(blockAny.data[field], blockType);
                blockTexts.add(blockAny.data[field].toLowerCase());
              }
            });
          }

          // Dispose of the block after indexing
          block.dispose();
        } catch (e) {
          // This should rarely happen now since we check if block is registered
          console.warn(`Failed to index registered block type: ${blockType}`, e);
        }
      }

      // Store the collected texts for this block type
      this.blockTypeToText.set(blockType, blockTexts);
    });

    // Dispose of the temporary workspace
    blockCreationWorkspace.dispose();
  }

  /**
   * Index dropdown field options if the field is a dropdown.
   *
   * @param field The field to check.
   * @param blockType The block type to associate the trigrams with.
   * @param blockTexts Set to store all text associated with the block.
   */
  private indexDropdownOptions(
    field: Blockly.Field,
    blockType: string,
    blockTexts: Set<string>
  ) {
    if (field instanceof Blockly.FieldDropdown) {
      field.getOptions(true).forEach((option) => {
        if (typeof option[0] === "string") {
          this.indexBlockText(option[0], blockType);
          blockTexts.add(option[0].toLowerCase());
        } else if ("alt" in option[0]) {
          this.indexBlockText(option[0].alt, blockType);
          blockTexts.add(option[0].alt.toLowerCase());
        }
      });
    }
  }

  /**
   * Finds blocks matching the search query.
   *
   * @param query The text to search for.
   * @returns An array of matching block types sorted by relevance.
   */
  findMatchingBlockTypes(query: string): string[] {
    if (!query || query.length === 0) {
      return [];
    }

    const normalizedQuery = query.toLowerCase().trim();

    // Short queries: use prefix matching
    if (normalizedQuery.length < 3) {
      return this.findByPrefix(normalizedQuery);
    }

    // First try substring matching for direct hits
    const substringMatches = this.findBySubstring(normalizedQuery);
    if (substringMatches.length > 0) {
      return substringMatches;
    }

    // If no direct substring matches, use trigram matching for fuzzy search
    const trigrams = this.generateTrigrams(normalizedQuery);
    if (trigrams.length === 0) {
      return [];
    }

    // For fuzzy matching, collect blocks that match at least 60% of trigrams
    const blockScores = new Map<string, number>();
    
    trigrams.forEach((trigram) => {
      const blocksWithTrigram = this.trigramsToBlocks.get(trigram) ?? new Set<string>();
      blocksWithTrigram.forEach((blockType) => {
        blockScores.set(blockType, (blockScores.get(blockType) || 0) + 1);
      });
    });

    // Filter blocks that have at least 60% of the trigrams
    const threshold = Math.max(1, Math.floor(trigrams.length * 0.6));
    const matches: string[] = [];
    
    blockScores.forEach((score, blockType) => {
      if (score >= threshold) {
        matches.push(blockType);
      }
    });

    // Sort by relevance (blocks with more matching trigrams come first)
    const sortedMatches = matches.sort((a, b) => {
      const scoreA = blockScores.get(a) || 0;
      const scoreB = blockScores.get(b) || 0;
      
      if (scoreA !== scoreB) {
        return scoreB - scoreA; // Higher score first
      }
      
      // For same scores, check if query is a substring
      const aTexts = this.blockTypeToText.get(a) ?? new Set();
      const bTexts = this.blockTypeToText.get(b) ?? new Set();
      
      const aHasSubstring = [...aTexts].some((text) =>
        text.includes(normalizedQuery)
      );
      const bHasSubstring = [...bTexts].some((text) =>
        text.includes(normalizedQuery)
      );
      
      if (aHasSubstring && !bHasSubstring) return -1;
      if (!aHasSubstring && bHasSubstring) return 1;
      
      // Finally, sort alphabetically
      return a.localeCompare(b);
    });

    return sortedMatches;
  }

  /**
   * Find blocks by prefix matching for short queries.
   *
   * @param prefix The prefix to match.
   * @returns Array of block types starting with the prefix.
   */
  private findByPrefix(prefix: string): string[] {
    const matches: string[] = [];

    this.blockTypeToText.forEach((texts, blockType) => {
      const hasMatch = [...texts].some((text) => text.startsWith(prefix));
      if (hasMatch) {
        matches.push(blockType);
      }
    });

    return matches.sort();
  }

  /**
   * Find blocks by substring matching.
   *
   * @param substring The substring to search for.
   * @returns Array of block types containing the substring.
   */
  private findBySubstring(substring: string): string[] {
    const matches: string[] = [];

    this.blockTypeToText.forEach((texts, blockType) => {
      const hasMatch = [...texts].some((text) => text.includes(substring));
      if (hasMatch) {
        matches.push(blockType);
      }
    });

    return matches.sort();
  }

  /**
   * Generates trigrams for the given text and associates them with the block type.
   *
   * @param text The text to generate trigrams from.
   * @param blockType The block type to associate with the trigrams.
   */
  private indexBlockText(text: string, blockType: string) {
    const trigrams = this.generateTrigrams(text);
    trigrams.forEach((trigram) => {
      const blockSet = this.trigramsToBlocks.get(trigram) ?? new Set<string>();
      blockSet.add(blockType);
      this.trigramsToBlocks.set(trigram, blockSet);
    });
  }

  /**
   * Generates a list of trigrams for a given string.
   *
   * @param input The string to generate trigrams from.
   * @returns An array of trigrams.
   */
  private generateTrigrams(input: string): string[] {
    const normalizedInput = input.toLowerCase();
    if (!normalizedInput) return [];
    if (normalizedInput.length <= 3) return [normalizedInput];

    const trigrams: string[] = [];
    for (let start = 0; start <= normalizedInput.length - 3; start++) {
      trigrams.push(normalizedInput.substring(start, start + 3));
    }

    return trigrams;
  }


  /**
   * Clears the index. Useful for re-indexing with new blocks.
   */
  clearIndex() {
    this.trigramsToBlocks.clear();
    this.blockTypeToText.clear();
  }
}
