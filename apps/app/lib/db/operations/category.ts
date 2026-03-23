import { db } from "..";
import { category, Category, NewCategory } from "../schema";
import {
  eq,
  and,
  or,
  like,
  ilike,
  gte,
  lte,
  isNull,
  isNotNull,
  sql,
  asc,
  desc,
} from "drizzle-orm";

export interface CategoryResult {
  category?: Category;
  categories?: Category[];
  error?: string;
  count?: number;
}

export interface CategoryFilter {
  name?: string;
  namePattern?: string;
  displayName?: string;
  displayNamePattern?: string;
  description?: string;
  descriptionPattern?: string;
  colour?: string;
  custom?: string;
  isVisible?: boolean;
  minDisplayOrder?: number;
  maxDisplayOrder?: number;
  limit?: number;
  offset?: number;
  orderBy?: "displayOrder" | "name" | "displayName";
  orderDirection?: "asc" | "desc";
}

// Find category by ID
export async function findCategoryById(id: string): Promise<Category | null> {
  const [result] = await db
    .select()
    .from(category)
    .where(eq(category.id, id))
    .limit(1);

  return result || null;
}

// Find category by exact name
export async function findCategoryByName(name: string): Promise<Category | null> {
  const [result] = await db
    .select()
    .from(category)
    .where(eq(category.name, name))
    .limit(1);

  return result || null;
}

// Get all visible categories ordered by display order
export async function getVisibleCategories(): Promise<Category[]> {
  const results = await db
    .select()
    .from(category)
    .where(eq(category.isVisible, true))
    .orderBy(asc(category.displayOrder));

  return results;
}

// Get all categories
export async function getAllCategories(): Promise<Category[]> {
  const results = await db
    .select()
    .from(category)
    .orderBy(asc(category.displayOrder));

  return results;
}

// Search categories with various filters
export async function searchCategories(filter: CategoryFilter): Promise<CategoryResult> {
  try {
    let query = db.select().from(category);
    const conditions = [];

    // Name exact match
    if (filter.name) {
      conditions.push(eq(category.name, filter.name));
    }

    // Name pattern match
    if (filter.namePattern) {
      conditions.push(ilike(category.name, `%${filter.namePattern}%`));
    }

    // Display name exact match
    if (filter.displayName) {
      conditions.push(eq(category.displayName, filter.displayName));
    }

    // Display name pattern match
    if (filter.displayNamePattern) {
      conditions.push(ilike(category.displayName, `%${filter.displayNamePattern}%`));
    }

    // Description pattern match
    if (filter.descriptionPattern) {
      conditions.push(ilike(category.description, `%${filter.descriptionPattern}%`));
    }

    // Colour exact match
    if (filter.colour) {
      conditions.push(eq(category.colour, filter.colour));
    }

    // Custom field exact match
    if (filter.custom) {
      conditions.push(eq(category.custom, filter.custom));
    }

    // Visibility filter
    if (filter.isVisible !== undefined) {
      conditions.push(eq(category.isVisible, filter.isVisible));
    }

    // Display order range
    if (filter.minDisplayOrder !== undefined) {
      conditions.push(gte(category.displayOrder, filter.minDisplayOrder));
    }
    if (filter.maxDisplayOrder !== undefined) {
      conditions.push(lte(category.displayOrder, filter.maxDisplayOrder));
    }

    // Apply conditions
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as typeof query;
    }

    // Apply ordering
    if (filter.orderBy) {
      const column = filter.orderBy === "displayOrder" ? category.displayOrder :
                     filter.orderBy === "name" ? category.name :
                     category.displayName;

      query = (filter.orderDirection === "desc"
        ? query.orderBy(desc(column))
        : query.orderBy(asc(column))) as typeof query;
    } else {
      // Default ordering by display order
      query = query.orderBy(asc(category.displayOrder)) as typeof query;
    }

    // Apply limit and offset
    if (filter.limit) {
      query = query.limit(filter.limit) as typeof query;
    }
    if (filter.offset) {
      query = query.offset(filter.offset) as typeof query;
    }

    const categories = await query;

    // Get total count if limit is applied
    let count = categories.length;
    if (filter.limit || filter.offset) {
      const countQuery = db
        .select({ count: sql<number>`count(*)` })
        .from(category);
      
      if (conditions.length > 0) {
        countQuery.where(and(...conditions));
      }
      
      const [countResult] = await countQuery;
      count = countResult.count;
    }

    return { categories, count };
  } catch (error) {
    console.error("Error searching categories:", error);
    return { error: "Failed to search categories", categories: [] };
  }
}

// Create a new category
export async function createCategory(data: NewCategory): Promise<CategoryResult> {
  try {
    const [newCategory] = await db
      .insert(category)
      .values(data)
      .returning();

    return { category: newCategory };
  } catch (error) {
    console.error("Error creating category:", error);
    return { error: "Failed to create category" };
  }
}

// Update a category
export async function updateCategory(
  id: string,
  data: Partial<NewCategory>
): Promise<CategoryResult> {
  try {
    const [updatedCategory] = await db
      .update(category)
      .set(data)
      .where(eq(category.id, id))
      .returning();

    if (!updatedCategory) {
      return { error: "Category not found" };
    }

    return { category: updatedCategory };
  } catch (error) {
    console.error("Error updating category:", error);
    return { error: "Failed to update category" };
  }
}

// Delete a category
export async function deleteCategory(id: string): Promise<CategoryResult> {
  try {
    const [deletedCategory] = await db
      .delete(category)
      .where(eq(category.id, id))
      .returning();

    if (!deletedCategory) {
      return { error: "Category not found" };
    }

    return { category: deletedCategory };
  } catch (error) {
    console.error("Error deleting category:", error);
    return { error: "Failed to delete category" };
  }
}

// Batch create categories
export async function createCategories(
  data: NewCategory[]
): Promise<CategoryResult> {
  try {
    const newCategories = await db
      .insert(category)
      .values(data)
      .returning();

    return { categories: newCategories };
  } catch (error) {
    console.error("Error creating categories:", error);
    return { error: "Failed to create categories", categories: [] };
  }
}

// Get categories by custom field value
export async function getCategoriesByCustom(custom: string): Promise<Category[]> {
  const results = await db
    .select()
    .from(category)
    .where(eq(category.custom, custom))
    .orderBy(asc(category.displayOrder));

  return results;
}

// Get top-level categories (those without spaces at the start of their name)
export async function getTopLevelCategories(): Promise<Category[]> {
  const results = await db
    .select()
    .from(category)
    .where(
      and(
        eq(category.isVisible, true),
        sql`${category.name} NOT LIKE '  %'`
      )
    )
    .orderBy(asc(category.displayOrder));

  return results;
}

// Get subcategories (those with spaces at the start of their name)
export async function getSubcategories(parentName: string): Promise<Category[]> {
  const results = await db
    .select()
    .from(category)
    .where(
      and(
        eq(category.isVisible, true),
        sql`${category.name} LIKE '  %'`,
        sql`${category.displayOrder} > (SELECT display_order FROM category WHERE name = ${parentName})`,
        sql`${category.displayOrder} < COALESCE(
          (SELECT MIN(display_order) FROM category 
           WHERE name NOT LIKE '  %' 
           AND display_order > (SELECT display_order FROM category WHERE name = ${parentName})),
          999999
        )`
      )
    )
    .orderBy(asc(category.displayOrder));

  return results;
}