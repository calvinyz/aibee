/**
 * Dynamic category color mapping system
 * This module manages block colors based on database category data
 */

import { Block } from "@/lib/db/schema";

// Global category color mapping - populated from database
let categoryColorMapping: { [categoryName: string]: string | number } = {};

/**
 * Sets the category color mapping from database categories
 * Called when categories are loaded from the server
 */
export function setCategoryColorMapping(
  categories: Array<{ name: string; colour: string | number }>
): void {
  categoryColorMapping = {};
  categories.forEach((category) => {
    if (category.name && category.colour) {
      categoryColorMapping[category.name] = category.colour;
    }
  });
}

/**
 * Gets the color for a block based on its categories
 * Uses the dynamic mapping populated from database categories
 */
export function getBlockColor(block: Block): number | string {
  // Default color if no categories or no match found
  const defaultColor = 290;

  // Check if block has categories
  if (
    !block.blkCategories ||
    !Array.isArray(block.blkCategories) ||
    block.blkCategories.length === 0
  ) {
    return defaultColor;
  }

  // Try to find exact matches first
  for (const category of block.blkCategories) {
    if (categoryColorMapping[category]) {
      const color = categoryColorMapping[category];
      // Convert string colors to numbers if they're valid numbers
      if (typeof color === "string") {
        const numColor = parseInt(color, 10);
        if (!isNaN(numColor)) {
          return numColor;
        }
        return color; // Return as string if it's a hex color or named color
      }
      return color;
    }
  }

  // If no exact match, try partial matches (case-insensitive)
  for (const category of block.blkCategories) {
    const categoryLower = category.toLowerCase();
    for (const [mappingCategory, color] of Object.entries(
      categoryColorMapping
    )) {
      const mappingCategoryLower = mappingCategory.toLowerCase();
      if (
        mappingCategoryLower.includes(categoryLower) ||
        categoryLower.includes(mappingCategoryLower)
      ) {
        // Convert string colors to numbers if they're valid numbers
        if (typeof color === "string") {
          const numColor = parseInt(color, 10);
          if (!isNaN(numColor)) {
            return numColor;
          }
          return color; // Return as string if it's a hex color or named color
        }
        return color;
      }
    }
  }

  // Return default color if no matches found
  return defaultColor;
}

/**
 * Gets the current category color mapping (for debugging)
 */
export function getCategoryColorMapping(): {
  [categoryName: string]: string | number;
} {
  return { ...categoryColorMapping };
}
