import { eq, and, desc } from "drizzle-orm";
import {
  grades,
  submissions,
  appUser,
  userAssignments,
  classMembers,
  type Grade,
  type NewGrade,
  type User,
  type Submission,
  type UserAssignment
} from "../schema";
import { db } from "..";

// Create a new grade
export async function createGrade(data: NewGrade): Promise<Grade> {
  const [createdGrade] = await db
    .insert(grades)
    .values(data)
    .returning();

  return createdGrade;
}

// Get grade by ID
export async function getGradeById(id: string): Promise<Grade | null> {
  const [grade] = await db
    .select()
    .from(grades)
    .where(eq(grades.id, id));

  return grade || null;
}

// Get grade for a specific submission
export async function getGradeBySubmission(submissionId: string): Promise<Grade | null> {
  const [grade] = await db
    .select()
    .from(grades)
    .where(eq(grades.submissionId, submissionId));

  return grade || null;
}

// Get all grades for a user
export async function getGradesByUser(userId: string): Promise<(Grade & { assignment: UserAssignment; submission: Submission })[]> {
  const results = await db
    .select({
      id: grades.id,
      submissionId: grades.submissionId,
      userId: grades.userId,
      assignmentId: grades.assignmentId,
      grade: grades.grade,
      comment: grades.comment,
      gradedBy: grades.gradedBy,
      gradedAt: grades.gradedAt,
      assignment: userAssignments,
      submission: submissions,
    })
    .from(grades)
    .innerJoin(userAssignments, eq(grades.assignmentId, userAssignments.id))
    .innerJoin(submissions, eq(grades.submissionId, submissions.id))
    .where(eq(grades.userId, userId))
    .orderBy(desc(grades.gradedAt));

  return results;
}

// Get all grades for an assignment
export async function getGradesByAssignment(assignmentId: string): Promise<(Grade & { user: User; submission: Submission })[]> {
  const results = await db
    .select({
      id: grades.id,
      submissionId: grades.submissionId,
      userId: grades.userId,
      assignmentId: grades.assignmentId,
      grade: grades.grade,
      comment: grades.comment,
      gradedBy: grades.gradedBy,
      gradedAt: grades.gradedAt,
      user: appUser,
      submission: submissions,
    })
    .from(grades)
    .innerJoin(appUser, eq(grades.userId, appUser.id))
    .innerJoin(submissions, eq(grades.submissionId, submissions.id))
    .where(eq(grades.assignmentId, assignmentId))
    .orderBy(desc(grades.gradedAt));

  return results;
}

// Get grades for a specific class (students in that class)
export async function getGradesByClass(classId: string): Promise<(Grade & { user: User; assignment: UserAssignment; submission: Submission })[]> {
  const results = await db
    .select({
      id: grades.id,
      submissionId: grades.submissionId,
      userId: grades.userId,
      assignmentId: grades.assignmentId,
      grade: grades.grade,
      comment: grades.comment,
      gradedBy: grades.gradedBy,
      gradedAt: grades.gradedAt,
      user: appUser,
      assignment: userAssignments,
      submission: submissions,
    })
    .from(grades)
    .innerJoin(appUser, eq(grades.userId, appUser.id))
    .innerJoin(userAssignments, eq(grades.assignmentId, userAssignments.id))
    .innerJoin(submissions, eq(grades.submissionId, submissions.id))
    .innerJoin(classMembers, eq(grades.userId, classMembers.userId))
    .where(eq(classMembers.classId, classId))
    .orderBy(desc(grades.gradedAt));

  return results;
}

// Update a grade
export async function updateGrade(
  id: string,
  updates: Partial<Omit<NewGrade, 'submissionId' | 'userId' | 'assignmentId'>>
): Promise<Grade | null> {
  const [updatedGrade] = await db
    .update(grades)
    .set({
      ...updates,
      gradedAt: new Date(),
    })
    .where(eq(grades.id, id))
    .returning();

  return updatedGrade || null;
}

// Create or update grade (upsert functionality)
export async function createOrUpdateGrade(data: NewGrade): Promise<Grade> {
  // Check if grade already exists for this submission
  const [existingGrade] = await db
    .select()
    .from(grades)
    .where(eq(grades.submissionId, data.submissionId));

  if (existingGrade) {
    // Update existing grade
    const [updatedGrade] = await db
      .update(grades)
      .set({
        grade: data.grade,
        comment: data.comment,
        gradedBy: data.gradedBy,
        gradedAt: new Date(),
      })
      .where(eq(grades.id, existingGrade.id))
      .returning();

    return updatedGrade;
  } else {
    // Create new grade
    const [createdGrade] = await db
      .insert(grades)
      .values({
        ...data,
        gradedAt: new Date(),
      })
      .returning();

    return createdGrade;
  }
}

// Delete a grade
export async function deleteGrade(id: string): Promise<boolean> {
  const result = await db.delete(grades).where(eq(grades.id, id));
  return result.rowCount !== null && result.rowCount > 0;
}

// Export types for use in other modules
export type { Grade, NewGrade };