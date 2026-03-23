import { eq, and, desc, asc } from "drizzle-orm";
import {
  submissions,
  appUser,
  userAssignments,
  classMembers,
  type Submission,
  type NewSubmission,
  type User,
  type UserAssignment
} from "../schema";
import { db } from "..";

// Create or update a submission (upsert functionality)
export async function createOrUpdateSubmission(data: NewSubmission): Promise<Submission> {
  // Check if submission already exists
  const [existingSubmission] = await db
    .select()
    .from(submissions)
    .where(
      and(
        eq(submissions.assignmentId, data.assignmentId),
        eq(submissions.userId, data.userId)
      )
    );

  if (existingSubmission) {
    // Update existing submission
    const [updatedSubmission] = await db
      .update(submissions)
      .set({
        ...data,
        updatedAt: new Date(),
        submittedAt: data.isSubmitted ? new Date() : existingSubmission.submittedAt,
      })
      .where(eq(submissions.id, existingSubmission.id))
      .returning();

    return updatedSubmission;
  } else {
    // Create new submission
    const [createdSubmission] = await db
      .insert(submissions)
      .values({
        ...data,
        submittedAt: data.isSubmitted ? new Date() : null,
      })
      .returning();

    return createdSubmission;
  }
}

// Get all submissions for an assignment with user information
export async function getSubmissionsByAssignment(assignmentId: string): Promise<(Submission & { user: User })[]> {
  const results = await db
    .select({
      id: submissions.id,
      assignmentId: submissions.assignmentId,
      userId: submissions.userId,
      answer: submissions.answer,
      content: submissions.content,
      isSubmitted: submissions.isSubmitted,
      submittedAt: submissions.submittedAt,
      updatedAt: submissions.updatedAt,
      user: appUser,
    })
    .from(submissions)
    .innerJoin(appUser, eq(submissions.userId, appUser.id))
    .where(eq(submissions.assignmentId, assignmentId))
    .orderBy(desc(submissions.submittedAt), desc(submissions.updatedAt));

  return results;
}

// Get a user's submission for a specific assignment
export async function getUserSubmission(assignmentId: string, userId: string): Promise<Submission | null> {
  const [submission] = await db
    .select()
    .from(submissions)
    .where(
      and(
        eq(submissions.assignmentId, assignmentId),
        eq(submissions.userId, userId)
      )
    );

  return submission || null;
}

// Get all submissions for a user with assignment information
export async function getSubmissionsByUser(userId: string): Promise<(Submission & { assignment: UserAssignment })[]> {
  const results = await db
    .select({
      id: submissions.id,
      assignmentId: submissions.assignmentId,
      userId: submissions.userId,
      answer: submissions.answer,
      content: submissions.content,
      isSubmitted: submissions.isSubmitted,
      submittedAt: submissions.submittedAt,
      updatedAt: submissions.updatedAt,
      assignment: userAssignments,
    })
    .from(submissions)
    .innerJoin(userAssignments, eq(submissions.assignmentId, userAssignments.id))
    .where(eq(submissions.userId, userId))
    .orderBy(desc(submissions.updatedAt));

  return results;
}

// Get submission by ID
export async function getSubmissionById(id: string): Promise<Submission | null> {
  const [submission] = await db
    .select()
    .from(submissions)
    .where(eq(submissions.id, id));

  return submission || null;
}

// Update submission
export async function updateSubmission(
  id: string,
  updates: Partial<Omit<NewSubmission, 'assignmentId' | 'userId'>>
): Promise<Submission | null> {
  const updateData: any = {
    ...updates,
    updatedAt: new Date(),
  };

  // Set submittedAt if isSubmitted is being set to true
  if (updates.isSubmitted === true) {
    updateData.submittedAt = new Date();
  } else if (updates.isSubmitted === false) {
    updateData.submittedAt = null;
  }

  const [updatedSubmission] = await db
    .update(submissions)
    .set(updateData)
    .where(eq(submissions.id, id))
    .returning();

  return updatedSubmission || null;
}

// Delete submission
export async function deleteSubmission(id: string): Promise<boolean> {
  const result = await db.delete(submissions).where(eq(submissions.id, id));
  return result.rowCount !== null && result.rowCount > 0;
}

// Get submission statistics for an assignment
export async function getAssignmentSubmissionStats(assignmentId: string): Promise<{
  total: number;
  submitted: number;
  pending: number;
  submissionRate: number;
}> {
  const allSubmissions = await db
    .select({ isSubmitted: submissions.isSubmitted })
    .from(submissions)
    .where(eq(submissions.assignmentId, assignmentId));

  const total = allSubmissions.length;
  const submitted = allSubmissions.filter(s => s.isSubmitted).length;
  const pending = total - submitted;
  const submissionRate = total > 0 ? Math.round((submitted / total) * 100) : 0;

  return {
    total,
    submitted,
    pending,
    submissionRate,
  };
}

// Get recent submissions across all assignments
export async function getRecentSubmissions(limit = 10): Promise<(Submission & { user: User; assignment: UserAssignment })[]> {
  const results = await db
    .select({
      id: submissions.id,
      assignmentId: submissions.assignmentId,
      userId: submissions.userId,
      answer: submissions.answer,
      content: submissions.content,
      isSubmitted: submissions.isSubmitted,
      submittedAt: submissions.submittedAt,
      updatedAt: submissions.updatedAt,
      user: appUser,
      assignment: userAssignments,
    })
    .from(submissions)
    .innerJoin(appUser, eq(submissions.userId, appUser.id))
    .innerJoin(userAssignments, eq(submissions.assignmentId, userAssignments.id))
    .where(eq(submissions.isSubmitted, true))
    .orderBy(desc(submissions.submittedAt))
    .limit(limit);

  return results;
}

// Check if a submission exists for a user and assignment
export async function submissionExists(assignmentId: string, userId: string): Promise<boolean> {
  const [result] = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(
      and(
        eq(submissions.assignmentId, assignmentId),
        eq(submissions.userId, userId)
      )
    );

  return !!result;
}

// Get submissions that are overdue (past due date and not submitted)
export async function getOverdueSubmissions(): Promise<(Submission & { user: User; assignment: UserAssignment })[]> {
  const results = await db
    .select({
      id: submissions.id,
      assignmentId: submissions.assignmentId,
      userId: submissions.userId,
      answer: submissions.answer,
      content: submissions.content,
      isSubmitted: submissions.isSubmitted,
      submittedAt: submissions.submittedAt,
      updatedAt: submissions.updatedAt,
      user: appUser,
      assignment: userAssignments,
    })
    .from(submissions)
    .innerJoin(appUser, eq(submissions.userId, appUser.id))
    .innerJoin(userAssignments, eq(submissions.assignmentId, userAssignments.id))
    .where(
      and(
        eq(submissions.isSubmitted, false),
        // Note: We'd need to add a check for userAssignments.dueDate < now()
        // This is a simplified version that gets all unsubmitted
      )
    )
    .orderBy(asc(userAssignments.dueDate));

  // Filter by due date in JavaScript (in a real implementation, you'd do this in the SQL query)
  const now = new Date();
  return results.filter(result =>
    result.assignment.dueDate && new Date(result.assignment.dueDate) < now
  );
}

// Get submissions for a specific class (students in that class)
export async function getSubmissionsByClass(classId: string): Promise<(Submission & { user: User; assignment: UserAssignment })[]> {
  const results = await db
    .select({
      id: submissions.id,
      assignmentId: submissions.assignmentId,
      userId: submissions.userId,
      answer: submissions.answer,
      content: submissions.content,
      isSubmitted: submissions.isSubmitted,
      submittedAt: submissions.submittedAt,
      updatedAt: submissions.updatedAt,
      user: appUser,
      assignment: userAssignments,
    })
    .from(submissions)
    .innerJoin(appUser, eq(submissions.userId, appUser.id))
    .innerJoin(userAssignments, eq(submissions.assignmentId, userAssignments.id))
    .innerJoin(classMembers, eq(submissions.userId, classMembers.userId))
    .where(eq(classMembers.classId, classId))
    .orderBy(desc(submissions.updatedAt));

  return results;
}

// Export types for use in other modules
export type { Submission, NewSubmission };