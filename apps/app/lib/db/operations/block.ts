import { db } from "..";
import { block, Block, NewBlock } from "../schema";
import {
  eq,
  and,
  or,
  like,
  ilike,
  inArray,
  arrayContains,
  arrayOverlaps,
  isNull,
  isNotNull,
  sql,
} from "drizzle-orm";

export interface BlockResult {
  block?: Block;
  blocks?: Block[];
  error?: string;
  count?: number;
}

export interface BlockFilter {
  name?: string;
  namePattern?: string;
  blkType?: string;
  itemType?: string;
  pyImport?: string;
  pyImportPattern?: string;
  module?: string;
  blkCategories?: string;
  tags?: string[];
  tagsMode?: "any" | "all";
  premiumLevel?: number;
  maxPremiumLevel?: number;
  hasOptionalParams?: boolean;
  limit?: number;
  offset?: number;
}

// Find block by ID
export async function findBlockById(id: string): Promise<Block | null> {
  const [result] = await db
    .select()
    .from(block)
    .where(eq(block.id, id))
    .limit(1);

  return result || null;
}

// Find blocks by exact name
export async function findBlocksByName(name: string): Promise<Block[]> {
  const results = await db.select().from(block).where(eq(block.name, name));

  return results;
}

// Find block by exact blk_type
export async function findBlockByType(blkType: string): Promise<Block | null> {
  const [result] = await db
    .select()
    .from(block)
    .where(eq(block.blkType, blkType))
    .limit(1);

  return result || null;
}

// Find multiple blocks by their blk_types
export async function findBlocksByTypes(blkTypes: string[]): Promise<Block[]> {
  if (blkTypes.length === 0) return [];

  const results = await db
    .select()
    .from(block)
    .where(inArray(block.blkType, blkTypes));

  return results;
}

// Search blocks with various filters
export async function searchBlocks(filter: BlockFilter): Promise<BlockResult> {
  try {
    let query = db.select().from(block);
    const conditions = [];

    // Name exact match
    if (filter.name) {
      conditions.push(eq(block.name, filter.name));
    }

    // Name pattern match (case-insensitive)
    if (filter.namePattern) {
      conditions.push(ilike(block.name, `%${filter.namePattern}%`));
    }

    // Block type
    if (filter.blkType) {
      conditions.push(eq(block.blkType, filter.blkType));
    }

    // Item type
    if (filter.itemType) {
      conditions.push(eq(block.itemType, filter.itemType));
    }

    // Python import exact
    if (filter.pyImport) {
      conditions.push(eq(block.pyImport, filter.pyImport));
    }

    // Python import pattern
    if (filter.pyImportPattern) {
      conditions.push(ilike(block.pyImport, `%${filter.pyImportPattern}%`));
    }

    // Module
    if (filter.module) {
      conditions.push(eq(block.module, filter.module));
    }

    // Category
    if (filter.blkCategories) {
      conditions.push(
        arrayContains(block.blkCategories, [filter.blkCategories])
      );
    }

    // Premium level exact match
    if (filter.premiumLevel !== undefined) {
      conditions.push(eq(block.premiumLevel, filter.premiumLevel));
    }

    // Max premium level (for user access filtering)
    if (filter.maxPremiumLevel !== undefined) {
      conditions.push(sql`${block.premiumLevel} <= ${filter.maxPremiumLevel}`);
    }

    // Has optional params
    if (filter.hasOptionalParams !== undefined) {
      if (filter.hasOptionalParams) {
        conditions.push(isNotNull(block.optionalParams));
      } else {
        conditions.push(isNull(block.optionalParams));
      }
    }

    // Tags filtering
    if (filter.tags && filter.tags.length > 0) {
      if (filter.tagsMode === "all") {
        // Block must have all specified tags
        conditions.push(arrayContains(block.tags, filter.tags));
      } else {
        // Block must have at least one of the specified tags (default)
        conditions.push(arrayOverlaps(block.tags, filter.tags));
      }
    }

    // Apply conditions
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query;
    }

    // Apply limit and offset for pagination
    if (filter.limit) {
      query = query.limit(filter.limit) as typeof query;
    }
    if (filter.offset) {
      query = query.offset(filter.offset) as typeof query;
    }

    const results = await query;

    return { blocks: results, count: results.length };
  } catch (error) {
    console.error("Error searching blocks:", error);
    return { error: "Failed to search blocks" };
  }
}

// Get blocks by item type
export async function getBlocksByItemType(itemType: string): Promise<Block[]> {
  const results = await db
    .select()
    .from(block)
    .where(eq(block.itemType, itemType));

  return results;
}

// Get blocks by category
export async function getBlocksByCategory(category: string): Promise<Block[]> {
  const results = await db
    .select()
    .from(block)
    .where(arrayContains(block.blkCategories, [category]));

  return results;
}

// Get blocks with a specific tag
export async function getBlocksByTag(tag: string): Promise<Block[]> {
  const results = await db
    .select()
    .from(block)
    .where(arrayContains(block.tags, [tag]));

  return results;
}

// Get blocks by premium level
export async function getBlocksByPremiumLevel(
  premiumLevel: number
): Promise<Block[]> {
  const results = await db
    .select()
    .from(block)
    .where(eq(block.premiumLevel, premiumLevel));

  return results;
}

// Get accessible blocks for a user based on their premium level
// Returns all blocks with premiumLevel <= userPremiumLevel
export async function getAccessibleBlocks(
  userPremiumLevel: number,
  options?: {
    itemType?: string;
    module?: string;
    limit?: number;
    offset?: number;
  }
): Promise<BlockResult> {
  try {
    // Build conditions first
    const conditions = [
      sql`${block.premiumLevel} <= ${userPremiumLevel}`,
    ];

    if (options?.itemType) {
      conditions.push(eq(block.itemType, options.itemType));
    }

    if (options?.module) {
      conditions.push(eq(block.module, options.module));
    }

    // Create complete query with conditions and pagination
    const query = db
      .select()
      .from(block)
      .where(and(...conditions))
      .limit(options?.limit ?? 100)
      .offset(options?.offset ?? 0);

    const results = await query;

    return { blocks: results, count: results.length };
  } catch (error) {
    console.error("Error getting accessible blocks:", error);
    return { error: "Failed to get accessible blocks" };
  }
}

// Create a new block
export async function createBlock(blockData: NewBlock): Promise<BlockResult> {
  try {
    const [newBlock] = await db.insert(block).values(blockData).returning();

    return { block: newBlock };
  } catch (error) {
    console.error("Error creating block:", error);
    return { error: "Failed to create block" };
  }
}

// Create multiple blocks (batch insert)
export async function createBlocks(
  blocksData: NewBlock[]
): Promise<BlockResult> {
  try {
    if (blocksData.length === 0) {
      return { blocks: [], count: 0 };
    }

    const newBlocks = await db.insert(block).values(blocksData).returning();

    return { blocks: newBlocks, count: newBlocks.length };
  } catch (error) {
    console.error("Error creating blocks:", error);
    return { error: "Failed to create blocks" };
  }
}

// Update a block
export async function updateBlock(
  id: string,
  updates: Partial<NewBlock>
): Promise<BlockResult> {
  try {
    const [updatedBlock] = await db
      .update(block)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(block.id, id))
      .returning();

    if (!updatedBlock) {
      return { error: "Block not found" };
    }

    return { block: updatedBlock };
  } catch (error) {
    console.error("Error updating block:", error);
    return { error: "Failed to update block" };
  }
}

// Update multiple blocks
export async function updateBlocks(
  ids: string[],
  updates: Partial<NewBlock>
): Promise<BlockResult> {
  try {
    if (ids.length === 0) {
      return { blocks: [], count: 0 };
    }

    const updatedBlocks = await db
      .update(block)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(inArray(block.id, ids))
      .returning();

    return { blocks: updatedBlocks, count: updatedBlocks.length };
  } catch (error) {
    console.error("Error updating blocks:", error);
    return { error: "Failed to update blocks" };
  }
}

// Delete a block
export async function deleteBlock(id: string): Promise<BlockResult> {
  try {
    const [deletedBlock] = await db
      .delete(block)
      .where(eq(block.id, id))
      .returning();

    if (!deletedBlock) {
      return { error: "Block not found" };
    }

    return { block: deletedBlock };
  } catch (error) {
    console.error("Error deleting block:", error);
    return { error: "Failed to delete block" };
  }
}

// Delete multiple blocks
export async function deleteBlocks(ids: string[]): Promise<BlockResult> {
  try {
    if (ids.length === 0) {
      return { blocks: [], count: 0 };
    }

    const deletedBlocks = await db
      .delete(block)
      .where(inArray(block.id, ids))
      .returning();

    return { blocks: deletedBlocks, count: deletedBlocks.length };
  } catch (error) {
    console.error("Error deleting blocks:", error);
    return { error: "Failed to delete blocks" };
  }
}

// Get all unique categories
export async function getBlockCategories(): Promise<string[]> {
  try {
    const results = await db
      .selectDistinct({ category: block.blkCategories })
      .from(block)
      .where(isNotNull(block.blkCategories));

    // Extract categories and flatten arrays
    const categories: string[] = [];
    results.forEach((r) => {
      if (r.category) {
        if (Array.isArray(r.category)) {
          categories.push(...r.category);
        } else {
          categories.push(r.category as string);
        }
      }
    });

    return [...new Set(categories)].sort();
  } catch (error) {
    console.error("Error getting categories:", error);
    return [];
  }
}

// Get all unique tags
export async function getAllTags(): Promise<string[]> {
  try {
    // Use SQL to unnest arrays and get distinct tags
    const query = sql`
      SELECT DISTINCT unnest(tags) as tag 
      FROM ${block} 
      WHERE tags IS NOT NULL 
      ORDER BY tag
    `;

    const results = await db.execute(query);
    return results.rows.map((r: any) => r.tag);
  } catch (error) {
    console.error("Error getting tags:", error);
    return [];
  }
}

// Get all unique modules
export async function getAllModules(): Promise<string[]> {
  try {
    const results = await db
      .selectDistinct({ module: block.module })
      .from(block)
      .where(isNotNull(block.module));

    return results
      .map((r) => r.module)
      .filter((m): m is string => m !== null)
      .sort();
  } catch (error) {
    console.error("Error getting modules:", error);
    return [];
  }
}

// Get blocks for a specific module with optional version
export async function getBlocksByModule(
  module: string,
  version?: string
): Promise<Block[]> {
  const conditions = [eq(block.module, module)];

  if (version) {
    conditions.push(eq(block.version, version));
  }

  const results = await db
    .select()
    .from(block)
    .where(and(...conditions));

  return results;
}

// Count blocks matching a filter
export async function countBlocks(filter?: BlockFilter): Promise<number> {
  try {
    let query = db.select({ count: sql<number>`count(*)` }).from(block);

    if (filter) {
      const conditions = [];

      if (filter.itemType) {
        conditions.push(eq(block.itemType, filter.itemType));
      }

      if (filter.module) {
        conditions.push(eq(block.module, filter.module));
      }

      if (filter.blkCategories) {
        conditions.push(
          arrayContains(block.blkCategories, [filter.blkCategories])
        );
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as typeof query;
      }
    }

    const [result] = await query;
    return result?.count || 0;
  } catch (error) {
    console.error("Error counting blocks:", error);
    return 0;
  }
}

// Check if a block with the given name and type already exists
export async function blockExists(
  name: string,
  blkType: string
): Promise<boolean> {
  const [result] = await db
    .select({ count: sql<number>`count(*)` })
    .from(block)
    .where(and(eq(block.name, name), eq(block.blkType, blkType)));

  return (result?.count || 0) > 0;
}

// Upsert a block (insert or update based on name and blkType)
export async function upsertBlock(blockData: NewBlock): Promise<BlockResult> {
  try {
    const exists = await blockExists(blockData.name, blockData.blkType);

    if (exists) {
      // Find the existing block
      const [existingBlock] = await db
        .select()
        .from(block)
        .where(
          and(
            eq(block.name, blockData.name),
            eq(block.blkType, blockData.blkType)
          )
        )
        .limit(1);

      if (existingBlock) {
        return updateBlock(existingBlock.id, blockData);
      }
    }

    // Insert new block
    return createBlock(blockData);
  } catch (error) {
    console.error("Error upserting block:", error);
    return { error: "Failed to upsert block" };
  }
}

// Get essential blocks (blockly and custom modules only)
// These are the core blocks that should always be loaded
export async function getEssentialBlocks(): Promise<Block[]> {
  try {
    const results = await db
      .select()
      .from(block);

    return results;
  } catch (error) {
    console.error("Error getting essential blocks:", error);
    return [];
  }
}
