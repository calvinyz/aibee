import { eq, and, asc } from "drizzle-orm";
import {
  tutorialAssignments,
  userAssignments,
  tutorial,
  type TutorialAssignment,
  type NewTutorialAssignment,
  type UserAssignment,
  type Tutorial
} from "../schema";
import { db } from "..";

// Add assignment to tutorial
export async function addAssignmentToTutorial(
  tutorialId: string,
  assignmentId: string,
  displayOrder?: number
): Promise<TutorialAssignment> {
  // Get the next display order if not provided
  if (displayOrder === undefined) {
    const existingAssignments = await db
      .select({ displayOrder: tutorialAssignments.displayOrder })
      .from(tutorialAssignments)
      .where(eq(tutorialAssignments.tutorialId, tutorialId))
      .orderBy(asc(tutorialAssignments.displayOrder));

    displayOrder = existingAssignments.length > 0
      ? Math.max(...existingAssignments.map(a => a.displayOrder || 0)) + 1
      : 0;
  }

  const [createdRelation] = await db
    .insert(tutorialAssignments)
    .values({
      tutorialId,
      assignmentId,
      displayOrder,
    })
    .returning();

  return createdRelation;
}

// Remove assignment from tutorial
export async function removeAssignmentFromTutorial(
  tutorialId: string,
  assignmentId: string
): Promise<boolean> {
  const result = await db
    .delete(tutorialAssignments)
    .where(
      and(
        eq(tutorialAssignments.tutorialId, tutorialId),
        eq(tutorialAssignments.assignmentId, assignmentId)
      )
    );

  return result.rowCount !== null && result.rowCount > 0;
}

// Get all assignments for a tutorial
export async function getTutorialAssignments(
  tutorialId: string
): Promise<(TutorialAssignment & { assignment: UserAssignment })[]> {
  const results = await db
    .select({
      id: tutorialAssignments.id,
      tutorialId: tutorialAssignments.tutorialId,
      assignmentId: tutorialAssignments.assignmentId,
      displayOrder: tutorialAssignments.displayOrder,
      addedAt: tutorialAssignments.addedAt,
      assignment: userAssignments,
    })
    .from(tutorialAssignments)
    .innerJoin(userAssignments, eq(tutorialAssignments.assignmentId, userAssignments.id))
    .where(eq(tutorialAssignments.tutorialId, tutorialId))
    .orderBy(asc(tutorialAssignments.displayOrder));

  return results;
}

// Update assignment order in tutorial
export async function updateAssignmentOrder(
  tutorialId: string,
  assignmentOrders: { assignmentId: string; displayOrder: number }[]
): Promise<boolean> {
  try {
    // Update each assignment's display order
    for (const { assignmentId, displayOrder } of assignmentOrders) {
      await db
        .update(tutorialAssignments)
        .set({ displayOrder })
        .where(
          and(
            eq(tutorialAssignments.tutorialId, tutorialId),
            eq(tutorialAssignments.assignmentId, assignmentId)
          )
        );
    }
    return true;
  } catch (error) {
    console.error('Error updating assignment order:', error);
    return false;
  }
}

// Get all tutorials that use a specific assignment
export async function getAssignmentTutorials(
  assignmentId: string
): Promise<(TutorialAssignment & { tutorial: Tutorial })[]> {
  const results = await db
    .select({
      id: tutorialAssignments.id,
      tutorialId: tutorialAssignments.tutorialId,
      assignmentId: tutorialAssignments.assignmentId,
      displayOrder: tutorialAssignments.displayOrder,
      addedAt: tutorialAssignments.addedAt,
      tutorial: tutorial,
    })
    .from(tutorialAssignments)
    .innerJoin(tutorial, eq(tutorialAssignments.tutorialId, tutorial.id))
    .where(eq(tutorialAssignments.assignmentId, assignmentId))
    .orderBy(asc(tutorialAssignments.addedAt));

  return results;
}

// Check if an assignment is used in a tutorial
export async function isAssignmentInTutorial(
  tutorialId: string,
  assignmentId: string
): Promise<boolean> {
  const [result] = await db
    .select({ id: tutorialAssignments.id })
    .from(tutorialAssignments)
    .where(
      and(
        eq(tutorialAssignments.tutorialId, tutorialId),
        eq(tutorialAssignments.assignmentId, assignmentId)
      )
    );

  return !!result;
}

// Get assignment usage count
export async function getAssignmentUsageCount(assignmentId: string): Promise<number> {
  const results = await db
    .select({ count: tutorialAssignments.id })
    .from(tutorialAssignments)
    .where(eq(tutorialAssignments.assignmentId, assignmentId));

  return results.length;
}

// Export types for use in other modules
export type { TutorialAssignment, NewTutorialAssignment };