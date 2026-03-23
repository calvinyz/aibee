import { eq, and, desc } from "drizzle-orm";
import {
  classMembers,
  appClass,
  appUser,
  project,
  tutorialAssignments,
  userAssignments,
  submissions,
  classTutorials,
  tutorialProjects,
  type ClassMember,
  type NewClassMember,
  type AppClass,
  type User,
  type Project,
  type UserAssignment
} from "../schema";
import { db } from "..";

// Add a member to a class
export async function addClassMember(data: NewClassMember): Promise<ClassMember> {
  const [createdMember] = await db
    .insert(classMembers)
    .values(data)
    .returning();

  return createdMember;
}

// Remove a member from a class
export async function removeClassMember(classId: string, userId: string): Promise<boolean> {
  const result = await db
    .delete(classMembers)
    .where(
      and(
        eq(classMembers.classId, classId),
        eq(classMembers.userId, userId)
      )
    );

  return result.rowCount !== null && result.rowCount > 0;
}

// Get all members of a class with user information
export async function getClassMembers(classId: string): Promise<(ClassMember & { user: User })[]> {
  const results = await db
    .select({
      id: classMembers.id,
      classId: classMembers.classId,
      userId: classMembers.userId,
      role: classMembers.role,
      joinedAt: classMembers.joinedAt,
      user: appUser,
    })
    .from(classMembers)
    .innerJoin(appUser, eq(classMembers.userId, appUser.id))
    .where(eq(classMembers.classId, classId))
    .orderBy(classMembers.joinedAt);

  return results;
}

// Check if a user is a member of a class
export async function isClassMember(classId: string, userId: string): Promise<boolean> {
  const [result] = await db
    .select({ id: classMembers.id })
    .from(classMembers)
    .where(
      and(
        eq(classMembers.classId, classId),
        eq(classMembers.userId, userId)
      )
    );

  return !!result;
}

// Check if a user is a teacher in a class
export async function isClassTeacher(classId: string, userId: string): Promise<boolean> {
  const [result] = await db
    .select({ id: classMembers.id })
    .from(classMembers)
    .where(
      and(
        eq(classMembers.classId, classId),
        eq(classMembers.userId, userId),
        eq(classMembers.role, 'teacher')
      )
    );

  return !!result;
}

// Get all classes for a user by role
export async function getUserClasses(userId: string, role?: 'teacher' | 'student'): Promise<AppClass[]> {
  const whereConditions = [eq(classMembers.userId, userId)];

  if (role) {
    whereConditions.push(eq(classMembers.role, role));
  }

  const query = db
    .select({
      id: appClass.id,
      title: appClass.title,
      description: appClass.description,
      classCode: appClass.classCode,
      createdAt: appClass.createdAt,
      updatedAt: appClass.updatedAt,
      createdBy: appClass.createdBy,
    })
    .from(classMembers)
    .innerJoin(appClass, eq(classMembers.classId, appClass.id))
    .where(and(...whereConditions));

  return query.orderBy(desc(appClass.updatedAt));
}

// Get all projects associated with tutorials in a class
export async function getClassTutorialProjects(classId: string): Promise<Project[]> {
  const results = await db
    .select({
      id: project.id,
      title: project.title,
      jsonData: project.jsonData,
      origJsonData: project.origJsonData,
      description: project.description,
      isPublic: project.isPublic,
      createdAt: project.createdAt,
      createdBy: project.createdBy,
      updatedAt: project.updatedAt,
      updatedBy: project.updatedBy,
      usedBy: project.usedBy,
      usedAt: project.usedAt,
    })
    .from(project)
    .innerJoin(tutorialProjects, eq(project.id, tutorialProjects.projectId))
    .innerJoin(classTutorials, eq(tutorialProjects.tutorialId, classTutorials.tutorialId))
    .where(eq(classTutorials.classId, classId));

  return results;
}

// Get all assignments associated with tutorials in a class
export async function getClassTutorialAssignments(classId: string): Promise<UserAssignment[]> {
  const results = await db
    .select({
      id: userAssignments.id,
      title: userAssignments.title,
      description: userAssignments.description,
      instructions: userAssignments.instructions,
      responseType: userAssignments.responseType,
      dueDate: userAssignments.dueDate,
      metadata: userAssignments.metadata,
      isPublic: userAssignments.isPublic,
      createdAt: userAssignments.createdAt,
      updatedAt: userAssignments.updatedAt,
      createdBy: userAssignments.createdBy,
      updatedBy: userAssignments.updatedBy,
      usedBy: userAssignments.usedBy,
      usedAt: userAssignments.usedAt,
    })
    .from(userAssignments)
    .innerJoin(tutorialAssignments, eq(userAssignments.id, tutorialAssignments.assignmentId))
    .innerJoin(classTutorials, eq(tutorialAssignments.tutorialId, classTutorials.tutorialId))
    .where(eq(classTutorials.classId, classId));

  return results;
}

// Duplicate projects for a student when they join a class
export async function duplicateClassProjectsForStudent(classId: string, userId: string): Promise<number> {
  const classProjects = await getClassTutorialProjects(classId);
  let duplicatedCount = 0;

  for (const originalProject of classProjects) {
    // Create a copy of the project for the student
    await db.insert(project).values({
      title: `${originalProject.title} (Copy)`,
      jsonData: originalProject.jsonData,
      origJsonData: originalProject.origJsonData,
      description: originalProject.description,
      isPublic: false, // Student copies are always private
      createdBy: userId,
      updatedBy: userId,
      usedBy: userId, // Mark as used by the student
    });

    duplicatedCount++;
  }

  return duplicatedCount;
}

// Create submission entries for a student when they join a class
export async function createSubmissionsForStudent(classId: string, userId: string): Promise<number> {
  const classAssignments = await getClassTutorialAssignments(classId);
  let createdCount = 0;

  for (const assignment of classAssignments) {
    // Check if submission already exists
    const [existingSubmission] = await db
      .select({ id: submissions.id })
      .from(submissions)
      .where(
        and(
          eq(submissions.assignmentId, assignment.id),
          eq(submissions.userId, userId)
        )
      );

    if (!existingSubmission) {
      await db.insert(submissions).values({
        assignmentId: assignment.id,
        userId: userId,
        answer: null,
        content: null,
        isSubmitted: false,
        submittedAt: null,
      });

      createdCount++;
    }
  }

  return createdCount;
}

// Join a class with automated workspace setup
export async function joinClassWithSetup(classCode: string, userId: string): Promise<{
  class: AppClass;
  member: ClassMember;
  duplicatedProjects: number;
  createdSubmissions: number;
}> {
  // First, get the class by code
  const [foundClass] = await db
    .select()
    .from(appClass)
    .where(eq(appClass.classCode, classCode.toUpperCase()));

  if (!foundClass) {
    throw new Error('Class not found');
  }

  // Check if user is already a member
  const existingMember = await isClassMember(foundClass.id, userId);
  if (existingMember) {
    throw new Error('Already a member of this class');
  }

  // Add user as student member
  const newMember = await addClassMember({
    classId: foundClass.id,
    userId: userId,
    role: 'student',
  });

  // Set up student workspace
  const duplicatedProjects = await duplicateClassProjectsForStudent(foundClass.id, userId);
  const createdSubmissions = await createSubmissionsForStudent(foundClass.id, userId);

  return {
    class: foundClass,
    member: newMember,
    duplicatedProjects,
    createdSubmissions,
  };
}

// Get class member info for a specific user
export async function getClassMember(classId: string, userId: string): Promise<ClassMember | null> {
  const [member] = await db
    .select()
    .from(classMembers)
    .where(
      and(
        eq(classMembers.classId, classId),
        eq(classMembers.userId, userId)
      )
    );

  return member || null;
}

// Export types for use in other modules
export type { ClassMember, NewClassMember };