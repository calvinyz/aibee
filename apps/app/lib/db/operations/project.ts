import { eq, and, desc, asc } from "drizzle-orm";
import { project, type Project, type NewProject } from "../schema";
import { db } from "..";

// Create a new project
export async function createProject(newProject: NewProject): Promise<Project> {
  const [createdProject] = await db
    .insert(project)
    .values(newProject)
    .returning();
  return createdProject;
}

// Get a project by ID
export async function getProjectById(id: string): Promise<Project | null> {
  const [foundProject] = await db
    .select()
    .from(project)
    .where(eq(project.id, id));
  return foundProject || null;
}

// Get all projects for a user
export async function getProjectsByUser(
  userId: string,
  includePublic = false
): Promise<Project[]> {
  if (includePublic) {
    return db
      .select()
      .from(project)
      .where(and(eq(project.createdBy, userId), eq(project.isPublic, true)))
      .orderBy(desc(project.updatedAt));
  }

  return db
    .select()
    .from(project)
    .where(eq(project.createdBy, userId))
    .orderBy(desc(project.updatedAt));
}

// Get all public projects
export async function getPublicProjects(
  limit = 50,
  offset = 0
): Promise<Project[]> {
  return db
    .select()
    .from(project)
    .where(eq(project.isPublic, true))
    .orderBy(desc(project.createdAt))
    .limit(limit)
    .offset(offset);
}

// Update a project
export async function updateProject(
  id: string,
  updates: Partial<NewProject> & { updatedBy: string }
): Promise<Project | null> {
  const [updatedProject] = await db
    .update(project)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(project.id, id))
    .returning();

  return updatedProject || null;
}

// Update project with both jsonData and origJsonData
export async function updateProjectWithOriginal(
  id: string,
  jsonData: any,
  origJsonData: any,
  updatedBy: string
): Promise<Project | null> {
  const [updatedProject] = await db
    .update(project)
    .set({
      jsonData,
      origJsonData,
      updatedBy,
      updatedAt: new Date(),
    })
    .where(eq(project.id, id))
    .returning();

  return updatedProject || null;
}

// Delete a project
export async function deleteProject(id: string): Promise<boolean> {
  const result = await db.delete(project).where(eq(project.id, id));
  return result.rowCount !== null && result.rowCount > 0;
}

// Check if a user owns a project
export async function isProjectOwner(
  projectId: string,
  userId: string
): Promise<boolean> {
  const [result] = await db
    .select({ id: project.id })
    .from(project)
    .where(and(eq(project.id, projectId), eq(project.createdBy, userId)));

  return !!result;
}

// Search projects by title or description
export async function searchProjects(
  searchTerm: string,
  userId?: string,
  publicOnly = false
): Promise<Project[]> {
  const searchPattern = `%${searchTerm}%`;

  let query = db.select().from(project);

  if (publicOnly) {
    query = query.where(eq(project.isPublic, true)) as typeof query;
  } else if (userId) {
    query = query.where(
      and(
        eq(project.createdBy, userId)
        // User can see their own projects regardless of public status
      )
    ) as typeof query;
  }

  // Note: This is a simple LIKE search. For production, consider using
  // PostgreSQL full-text search or a dedicated search service
  const results = await query;

  return results.filter(
    (p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.description &&
        p.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );
}

// Get recent projects
export async function getRecentProjects(
  userId: string,
  limit = 10
): Promise<Project[]> {
  return db
    .select()
    .from(project)
    .where(eq(project.createdBy, userId))
    .orderBy(desc(project.updatedAt))
    .limit(limit);
}

// Export types for use in other modules
export type { Project, NewProject };
