import { eq, and, desc, gte, lte } from "drizzle-orm";
import { userAssignments, type UserAssignment, type NewUserAssignment } from "../schema";
import { db } from "..";

// Create a new assignment
export async function createUserAssignment(newAssignment: Omit<NewUserAssignment, 'updatedBy'>): Promise<UserAssignment> {
  const assignmentData = {
    ...newAssignment,
    updatedBy: newAssignment.createdBy,
  };

  const [createdAssignment] = await db
    .insert(userAssignments)
    .values(assignmentData)
    .returning();
  return createdAssignment;
}

// Get an assignment by ID
export async function getUserAssignmentById(id: string, userId?: string): Promise<UserAssignment | null> {
  const [foundAssignment] = await db
    .select()
    .from(userAssignments)
    .where(eq(userAssignments.id, id));

  if (!foundAssignment) return null;

  // Check access permissions
  if (userId && foundAssignment.createdBy !== userId && !foundAssignment.isPublic) {
    return null;
  }

  return foundAssignment;
}

// Get all assignments for a user
export async function getUserAssignmentsByUser(
  userId: string,
  responseType?: string
): Promise<UserAssignment[]> {
  const conditions = [eq(userAssignments.createdBy, userId)];

  if (responseType) {
    conditions.push(eq(userAssignments.responseType, responseType));
  }

  return db
    .select()
    .from(userAssignments)
    .where(and(...conditions))
    .orderBy(desc(userAssignments.updatedAt));
}

// Update an assignment
export async function updateUserAssignment(
  id: string,
  updates: Partial<NewUserAssignment> & { updatedBy: string }
): Promise<UserAssignment | null> {
  const [updatedAssignment] = await db
    .update(userAssignments)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(userAssignments.id, id))
    .returning();

  return updatedAssignment || null;
}

// Delete an assignment
export async function deleteUserAssignment(id: string): Promise<boolean> {
  const result = await db.delete(userAssignments).where(eq(userAssignments.id, id));
  return result.rowCount !== null && result.rowCount > 0;
}

// Check if a user owns an assignment
export async function isUserAssignmentOwner(
  assignmentId: string,
  userId: string
): Promise<boolean> {
  const [result] = await db
    .select({ id: userAssignments.id })
    .from(userAssignments)
    .where(and(eq(userAssignments.id, assignmentId), eq(userAssignments.createdBy, userId)));

  return !!result;
}

// Search assignments by title or description
export async function searchUserAssignments(
  userId: string,
  searchTerm: string,
  responseType?: string
): Promise<UserAssignment[]> {
  const conditions = [eq(userAssignments.createdBy, userId)];

  if (responseType) {
    conditions.push(eq(userAssignments.responseType, responseType));
  }

  const results = await db
    .select()
    .from(userAssignments)
    .where(and(...conditions));

  return results.filter(
    (a) =>
      a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.description &&
        a.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      a.instructions.toLowerCase().includes(searchTerm.toLowerCase())
  );
}

// Get public assignments
export async function getPublicUserAssignments(
  limit = 50,
  offset = 0
): Promise<UserAssignment[]> {
  return db
    .select()
    .from(userAssignments)
    .where(eq(userAssignments.isPublic, true))
    .orderBy(desc(userAssignments.createdAt))
    .limit(limit)
    .offset(offset);
}

// Get assignments by due date
export async function getAssignmentsByDueDate(
  userId: string,
  startDate?: Date,
  endDate?: Date
): Promise<UserAssignment[]> {
  const conditions = [eq(userAssignments.createdBy, userId)];

  if (startDate) {
    conditions.push(gte(userAssignments.dueDate, startDate));
  }
  if (endDate) {
    conditions.push(lte(userAssignments.dueDate, endDate));
  }

  return db
    .select()
    .from(userAssignments)
    .where(and(...conditions))
    .orderBy(desc(userAssignments.dueDate));
}

// Export types for use in other modules
export type { UserAssignment, NewUserAssignment };