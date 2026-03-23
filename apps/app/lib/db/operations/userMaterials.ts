import { eq, and, desc, ilike } from "drizzle-orm";
import { userMaterials, type UserMaterial, type NewUserMaterial } from "../schema";
import { db } from "..";

// Create a new material
export async function createUserMaterial(newMaterial: Omit<NewUserMaterial, 'updatedBy'>): Promise<UserMaterial> {
  const materialData = {
    ...newMaterial,
    updatedBy: newMaterial.createdBy,
  };

  const [createdMaterial] = await db
    .insert(userMaterials)
    .values(materialData)
    .returning();
  return createdMaterial;
}

// Get a material by ID
export async function getUserMaterialById(id: string, userId?: string): Promise<UserMaterial | null> {
  const [foundMaterial] = await db
    .select()
    .from(userMaterials)
    .where(eq(userMaterials.id, id));

  if (!foundMaterial) return null;

  // Check access permissions
  if (userId && foundMaterial.createdBy !== userId && !foundMaterial.isPublic) {
    return null;
  }

  return foundMaterial;
}

// Get all materials for a user
export async function getUserMaterialsByUser(
  userId: string,
  type?: string
): Promise<UserMaterial[]> {
  const conditions = [eq(userMaterials.createdBy, userId)];

  if (type) {
    conditions.push(eq(userMaterials.type, type));
  }

  return db
    .select()
    .from(userMaterials)
    .where(and(...conditions))
    .orderBy(desc(userMaterials.updatedAt));
}

// Update a material
export async function updateUserMaterial(
  id: string,
  updates: Partial<NewUserMaterial> & { updatedBy: string }
): Promise<UserMaterial | null> {
  const [updatedMaterial] = await db
    .update(userMaterials)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(userMaterials.id, id))
    .returning();

  return updatedMaterial || null;
}

// Delete a material
export async function deleteUserMaterial(id: string): Promise<boolean> {
  const result = await db.delete(userMaterials).where(eq(userMaterials.id, id));
  return result.rowCount !== null && result.rowCount > 0;
}

// Check if a user owns a material
export async function isUserMaterialOwner(
  materialId: string,
  userId: string
): Promise<boolean> {
  const [result] = await db
    .select({ id: userMaterials.id })
    .from(userMaterials)
    .where(and(eq(userMaterials.id, materialId), eq(userMaterials.createdBy, userId)));

  return !!result;
}

// Search materials by title or description
export async function searchUserMaterials(
  userId: string,
  searchTerm: string,
  type?: string
): Promise<UserMaterial[]> {
  const conditions = [eq(userMaterials.createdBy, userId)];

  if (type) {
    conditions.push(eq(userMaterials.type, type));
  }

  const results = await db
    .select()
    .from(userMaterials)
    .where(and(...conditions));

  return results.filter(
    (m) =>
      m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.description &&
        m.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );
}

// Get public materials
export async function getPublicUserMaterials(
  limit = 50,
  offset = 0
): Promise<UserMaterial[]> {
  return db
    .select()
    .from(userMaterials)
    .where(eq(userMaterials.isPublic, true))
    .orderBy(desc(userMaterials.createdAt))
    .limit(limit)
    .offset(offset);
}

// Export types for use in other modules
export type { UserMaterial, NewUserMaterial };