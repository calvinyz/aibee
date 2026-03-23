import { eq, and, asc } from "drizzle-orm";
import {
  tutorialProjects,
  project,
  tutorial,
  type TutorialProject,
  type NewTutorialProject,
  type Project,
  type Tutorial
} from "../schema";
import { db } from "..";

// Add project to tutorial
export async function addProjectToTutorial(
  tutorialId: string,
  projectId: string,
  displayOrder?: number
): Promise<TutorialProject> {
  // Get the next display order if not provided
  if (displayOrder === undefined) {
    const existingProjects = await db
      .select({ displayOrder: tutorialProjects.displayOrder })
      .from(tutorialProjects)
      .where(eq(tutorialProjects.tutorialId, tutorialId))
      .orderBy(asc(tutorialProjects.displayOrder));

    displayOrder = existingProjects.length > 0
      ? Math.max(...existingProjects.map(p => p.displayOrder || 0)) + 1
      : 0;
  }

  const [createdRelation] = await db
    .insert(tutorialProjects)
    .values({
      tutorialId,
      projectId,
      displayOrder,
    })
    .returning();

  return createdRelation;
}

// Remove project from tutorial
export async function removeProjectFromTutorial(
  tutorialId: string,
  projectId: string
): Promise<boolean> {
  const result = await db
    .delete(tutorialProjects)
    .where(
      and(
        eq(tutorialProjects.tutorialId, tutorialId),
        eq(tutorialProjects.projectId, projectId)
      )
    );

  return result.rowCount !== null && result.rowCount > 0;
}

// Get all projects for a tutorial
export async function getTutorialProjects(
  tutorialId: string
): Promise<(TutorialProject & { project: Project })[]> {
  const results = await db
    .select({
      id: tutorialProjects.id,
      tutorialId: tutorialProjects.tutorialId,
      projectId: tutorialProjects.projectId,
      displayOrder: tutorialProjects.displayOrder,
      addedAt: tutorialProjects.addedAt,
      project: project,
    })
    .from(tutorialProjects)
    .innerJoin(project, eq(tutorialProjects.projectId, project.id))
    .where(eq(tutorialProjects.tutorialId, tutorialId))
    .orderBy(asc(tutorialProjects.displayOrder));

  return results;
}

// Update project order in tutorial
export async function updateProjectOrder(
  tutorialId: string,
  projectOrders: { projectId: string; displayOrder: number }[]
): Promise<boolean> {
  try {
    // Update each project's display order
    for (const { projectId, displayOrder } of projectOrders) {
      await db
        .update(tutorialProjects)
        .set({ displayOrder })
        .where(
          and(
            eq(tutorialProjects.tutorialId, tutorialId),
            eq(tutorialProjects.projectId, projectId)
          )
        );
    }
    return true;
  } catch (error) {
    console.error('Error updating project order:', error);
    return false;
  }
}

// Get all tutorials that use a specific project
export async function getProjectTutorials(
  projectId: string
): Promise<(TutorialProject & { tutorial: Tutorial })[]> {
  const results = await db
    .select({
      id: tutorialProjects.id,
      tutorialId: tutorialProjects.tutorialId,
      projectId: tutorialProjects.projectId,
      displayOrder: tutorialProjects.displayOrder,
      addedAt: tutorialProjects.addedAt,
      tutorial: tutorial,
    })
    .from(tutorialProjects)
    .innerJoin(tutorial, eq(tutorialProjects.tutorialId, tutorial.id))
    .where(eq(tutorialProjects.projectId, projectId))
    .orderBy(asc(tutorialProjects.addedAt));

  return results;
}

// Check if a project is used in a tutorial
export async function isProjectInTutorial(
  tutorialId: string,
  projectId: string
): Promise<boolean> {
  const [result] = await db
    .select({ id: tutorialProjects.id })
    .from(tutorialProjects)
    .where(
      and(
        eq(tutorialProjects.tutorialId, tutorialId),
        eq(tutorialProjects.projectId, projectId)
      )
    );

  return !!result;
}

// Get project usage count
export async function getProjectUsageCount(projectId: string): Promise<number> {
  const results = await db
    .select({ count: tutorialProjects.id })
    .from(tutorialProjects)
    .where(eq(tutorialProjects.projectId, projectId));

  return results.length;
}

// Export types for use in other modules
export type { TutorialProject, NewTutorialProject };