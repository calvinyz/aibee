import { eq, and, asc } from "drizzle-orm";
import {
  tutorialMaterials,
  userMaterials,
  tutorial,
  type TutorialMaterial,
  type NewTutorialMaterial,
  type UserMaterial,
  type Tutorial
} from "../schema";
import { db } from "..";

// Add material to tutorial
export async function addMaterialToTutorial(
  tutorialId: string,
  materialId: string,
  displayOrder?: number
): Promise<TutorialMaterial> {
  // Get the next display order if not provided
  if (displayOrder === undefined) {
    const existingMaterials = await db
      .select({ displayOrder: tutorialMaterials.displayOrder })
      .from(tutorialMaterials)
      .where(eq(tutorialMaterials.tutorialId, tutorialId))
      .orderBy(asc(tutorialMaterials.displayOrder));

    displayOrder = existingMaterials.length > 0
      ? Math.max(...existingMaterials.map(m => m.displayOrder || 0)) + 1
      : 0;
  }

  const [createdRelation] = await db
    .insert(tutorialMaterials)
    .values({
      tutorialId,
      materialId,
      displayOrder,
    })
    .returning();

  return createdRelation;
}

// Remove material from tutorial
export async function removeMaterialFromTutorial(
  tutorialId: string,
  materialId: string
): Promise<boolean> {
  const result = await db
    .delete(tutorialMaterials)
    .where(
      and(
        eq(tutorialMaterials.tutorialId, tutorialId),
        eq(tutorialMaterials.materialId, materialId)
      )
    );

  return result.rowCount !== null && result.rowCount > 0;
}

// Get all materials for a tutorial
export async function getTutorialMaterials(
  tutorialId: string
): Promise<(TutorialMaterial & { material: UserMaterial })[]> {
  const results = await db
    .select({
      id: tutorialMaterials.id,
      tutorialId: tutorialMaterials.tutorialId,
      materialId: tutorialMaterials.materialId,
      displayOrder: tutorialMaterials.displayOrder,
      addedAt: tutorialMaterials.addedAt,
      material: userMaterials,
    })
    .from(tutorialMaterials)
    .innerJoin(userMaterials, eq(tutorialMaterials.materialId, userMaterials.id))
    .where(eq(tutorialMaterials.tutorialId, tutorialId))
    .orderBy(asc(tutorialMaterials.displayOrder));

  return results;
}

// Update material order in tutorial
export async function updateMaterialOrder(
  tutorialId: string,
  materialOrders: { materialId: string; displayOrder: number }[]
): Promise<boolean> {
  try {
    // Update each material's display order
    for (const { materialId, displayOrder } of materialOrders) {
      await db
        .update(tutorialMaterials)
        .set({ displayOrder })
        .where(
          and(
            eq(tutorialMaterials.tutorialId, tutorialId),
            eq(tutorialMaterials.materialId, materialId)
          )
        );
    }
    return true;
  } catch (error) {
    console.error('Error updating material order:', error);
    return false;
  }
}

// Get all tutorials that use a specific material
export async function getMaterialTutorials(
  materialId: string
): Promise<(TutorialMaterial & { tutorial: Tutorial })[]> {
  const results = await db
    .select({
      id: tutorialMaterials.id,
      tutorialId: tutorialMaterials.tutorialId,
      materialId: tutorialMaterials.materialId,
      displayOrder: tutorialMaterials.displayOrder,
      addedAt: tutorialMaterials.addedAt,
      tutorial: tutorial,
    })
    .from(tutorialMaterials)
    .innerJoin(tutorial, eq(tutorialMaterials.tutorialId, tutorial.id))
    .where(eq(tutorialMaterials.materialId, materialId))
    .orderBy(asc(tutorialMaterials.addedAt));

  return results;
}

// Check if a material is used in a tutorial
export async function isMaterialInTutorial(
  tutorialId: string,
  materialId: string
): Promise<boolean> {
  const [result] = await db
    .select({ id: tutorialMaterials.id })
    .from(tutorialMaterials)
    .where(
      and(
        eq(tutorialMaterials.tutorialId, tutorialId),
        eq(tutorialMaterials.materialId, materialId)
      )
    );

  return !!result;
}

// Get material usage count
export async function getMaterialUsageCount(materialId: string): Promise<number> {
  const results = await db
    .select({ count: tutorialMaterials.id })
    .from(tutorialMaterials)
    .where(eq(tutorialMaterials.materialId, materialId));

  return results.length;
}

// Export types for use in other modules
export type { TutorialMaterial, NewTutorialMaterial };