import { eq, and, desc } from "drizzle-orm";
import { appClass, classTutorials, tutorial, type AppClass, type NewAppClass, type Tutorial } from "../schema";
import { db } from "..";

// Generate unique 8-character alphanumeric class code
export async function generateUniqueClassCode(): Promise<string> {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let attempts = 0;
  const maxAttempts = 100;

  while (attempts < maxAttempts) {
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    // Check if code already exists
    const existing = await getClassByCode(code);
    if (!existing) {
      return code;
    }
    attempts++;
  }

  throw new Error('Unable to generate unique class code after maximum attempts');
}

// Create a new class with auto-generated class code
export async function createAppClass(data: Omit<NewAppClass, 'classCode'>): Promise<AppClass> {
  const classCode = await generateUniqueClassCode();

  const [createdClass] = await db
    .insert(appClass)
    .values({
      ...data,
      classCode,
    })
    .returning();

  return createdClass;
}

// Get a class by ID
export async function getAppClassById(id: string): Promise<AppClass | null> {
  const [foundClass] = await db
    .select()
    .from(appClass)
    .where(eq(appClass.id, id));

  return foundClass || null;
}

// Get a class by class code
export async function getClassByCode(classCode: string): Promise<AppClass | null> {
  const [foundClass] = await db
    .select()
    .from(appClass)
    .where(eq(appClass.classCode, classCode.toUpperCase()));

  return foundClass || null;
}

// Get classes created by a user (teacher role)
export async function getClassesByUser(userId: string): Promise<AppClass[]> {
  return db
    .select()
    .from(appClass)
    .where(eq(appClass.createdBy, userId))
    .orderBy(desc(appClass.updatedAt));
}

// Update a class
export async function updateAppClass(
  id: string,
  updates: Partial<Omit<NewAppClass, 'classCode' | 'createdBy'>>
): Promise<AppClass | null> {
  const [updatedClass] = await db
    .update(appClass)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(appClass.id, id))
    .returning();

  return updatedClass || null;
}

// Delete a class
export async function deleteAppClass(id: string): Promise<boolean> {
  const result = await db.delete(appClass).where(eq(appClass.id, id));
  return result.rowCount !== null && result.rowCount > 0;
}

// Check if a user is the creator of a class
export async function isClassCreator(classId: string, userId: string): Promise<boolean> {
  const [result] = await db
    .select({ id: appClass.id })
    .from(appClass)
    .where(and(eq(appClass.id, classId), eq(appClass.createdBy, userId)));

  return !!result;
}

// Search classes by title or description (for public classes)
export async function searchClasses(searchTerm: string): Promise<AppClass[]> {
  const results = await db
    .select()
    .from(appClass)
    .orderBy(desc(appClass.createdAt));

  return results.filter(
    (c) =>
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.description &&
        c.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );
}

// Get tutorials associated with a class
export async function getClassTutorials(classId: string): Promise<Tutorial[]> {
  const results = await db
    .select({
      id: tutorial.id,
      title: tutorial.title,
      description: tutorial.description,
      tags: tutorial.tags,
      isPublic: tutorial.isPublic,
      createdAt: tutorial.createdAt,
      createdBy: tutorial.createdBy,
      updatedAt: tutorial.updatedAt,
      updatedBy: tutorial.updatedBy,
      usedBy: tutorial.usedBy,
      usedAt: tutorial.usedAt,
    })
    .from(tutorial)
    .innerJoin(classTutorials, eq(tutorial.id, classTutorials.tutorialId))
    .where(eq(classTutorials.classId, classId))
    .orderBy(classTutorials.displayOrder, tutorial.title);

  return results;
}

// Add a tutorial to a class
export async function addTutorialToClass(
  classId: string,
  tutorialId: string,
  displayOrder: number
): Promise<void> {
  await db.insert(classTutorials).values({
    classId,
    tutorialId,
    displayOrder,
  });
}

// Remove a tutorial from a class
export async function removeTutorialFromClass(
  classId: string,
  tutorialId: string
): Promise<void> {
  await db
    .delete(classTutorials)
    .where(
      and(
        eq(classTutorials.classId, classId),
        eq(classTutorials.tutorialId, tutorialId)
      )
    );
}

// Update class tutorial associations (replace all)
export async function updateClassTutorials(
  classId: string,
  tutorialIds: { tutorialId: string; displayOrder: number }[]
): Promise<void> {
  try {
    // Remove all existing associations
    await db.delete(classTutorials).where(eq(classTutorials.classId, classId));

    // Add new associations
    if (tutorialIds.length > 0) {
      await db.insert(classTutorials).values(
        tutorialIds.map((item) => ({
          classId,
          tutorialId: item.tutorialId,
          displayOrder: item.displayOrder,
        }))
      );
    }
  } catch (error) {
    console.error('Error updating class tutorials:', error);
    // Check if the error is due to missing table
    if (error instanceof Error && error.message.includes('relation "class_tutorials" does not exist')) {
      throw new Error('Class tutorials table does not exist. Please run database migrations.');
    }
    throw error;
  }
}

// Export types for use in other modules
export type { AppClass, NewAppClass };