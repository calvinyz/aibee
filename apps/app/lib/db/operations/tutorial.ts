import { eq, and, desc, asc, or } from "drizzle-orm";
import {
  tutorial,
  tutorialMaterials,
  tutorialAssignments,
  tutorialProjects,
  userMaterials,
  userAssignments,
  project,
  type Tutorial,
  type NewTutorial,
  type TutorialMaterial,
  type TutorialAssignment,
  type TutorialProject,
  type UserMaterial,
  type UserAssignment,
  type Project
} from "../schema";
import { db } from "..";

// Enhanced interfaces for the new tutorial system
export interface AttachmentItem {
  id: string;
  type: 'material' | 'project' | 'assignment';
  title: string;
  description?: string | null;
  displayOrder: number;
  metadata?: {
    // For materials
    url?: string;
    materialType?: string;
    // For assignments
    dueDate?: string;
    responseType?: string;
    instructions?: string;
    // For projects
    jsonData?: object;
  };
}

export interface TutorialWithAttachments extends Tutorial {
  attachments: AttachmentItem[];
}

export interface TutorialFormState {
  title: string;
  description: string;
  tags: string[];
  isPublic: boolean;
  attachments: AttachmentItem[];
}

// Create a new tutorial with attachments
export async function createTutorialWithAttachments(
  tutorialData: TutorialFormState,
  userId: string
): Promise<TutorialWithAttachments> {
  // Validate minimum attachment requirement
  if (tutorialData.attachments.length === 0) {
    throw new Error('Tutorial must have at least 1 attachment');
  }

  return await db.transaction(async (tx) => {
    // 1. Create tutorial
    const [newTutorial] = await tx
      .insert(tutorial)
      .values({
        title: tutorialData.title,
        description: tutorialData.description,
        tags: tutorialData.tags,
        isPublic: tutorialData.isPublic,
        createdBy: userId,
        updatedBy: userId,
      })
      .returning();

    // 2. Add attachments
    const materialAttachments = tutorialData.attachments.filter(item => item.type === 'material');
    const projectAttachments = tutorialData.attachments.filter(item => item.type === 'project');
    const assignmentAttachments = tutorialData.attachments.filter(item => item.type === 'assignment');

    // Insert junction records for materials
    if (materialAttachments.length > 0) {
      await tx.insert(tutorialMaterials).values(
        materialAttachments.map(item => ({
          tutorialId: newTutorial.id,
          materialId: item.id,
          displayOrder: item.displayOrder,
        }))
      );
    }

    // Insert junction records for projects
    if (projectAttachments.length > 0) {
      await tx.insert(tutorialProjects).values(
        projectAttachments.map(item => ({
          tutorialId: newTutorial.id,
          projectId: item.id,
          displayOrder: item.displayOrder,
        }))
      );
    }

    // Insert junction records for assignments
    if (assignmentAttachments.length > 0) {
      await tx.insert(tutorialAssignments).values(
        assignmentAttachments.map(item => ({
          tutorialId: newTutorial.id,
          assignmentId: item.id,
          displayOrder: item.displayOrder,
        }))
      );
    }

    // 3. Return tutorial with attachments
    return {
      ...newTutorial,
      attachments: tutorialData.attachments,
    };
  });
}

// Update tutorial with attachments
export async function updateTutorialWithAttachments(
  tutorialId: string,
  tutorialData: TutorialFormState,
  userId: string
): Promise<TutorialWithAttachments> {
  // Validate minimum attachment requirement
  if (tutorialData.attachments.length === 0) {
    throw new Error('Tutorial must have at least 1 attachment');
  }

  return await db.transaction(async (tx) => {
    // 1. Update tutorial basic info
    const [updatedTutorial] = await tx
      .update(tutorial)
      .set({
        title: tutorialData.title,
        description: tutorialData.description,
        tags: tutorialData.tags,
        isPublic: tutorialData.isPublic,
        updatedBy: userId,
        updatedAt: new Date(),
      })
      .where(eq(tutorial.id, tutorialId))
      .returning();

    if (!updatedTutorial) {
      throw new Error('Tutorial not found');
    }

    // 2. Clear existing attachments
    await tx.delete(tutorialMaterials).where(eq(tutorialMaterials.tutorialId, tutorialId));
    await tx.delete(tutorialProjects).where(eq(tutorialProjects.tutorialId, tutorialId));
    await tx.delete(tutorialAssignments).where(eq(tutorialAssignments.tutorialId, tutorialId));

    // 3. Add new attachments
    const materialAttachments = tutorialData.attachments.filter(item => item.type === 'material');
    const projectAttachments = tutorialData.attachments.filter(item => item.type === 'project');
    const assignmentAttachments = tutorialData.attachments.filter(item => item.type === 'assignment');

    // Insert junction records for materials
    if (materialAttachments.length > 0) {
      await tx.insert(tutorialMaterials).values(
        materialAttachments.map(item => ({
          tutorialId: tutorialId,
          materialId: item.id,
          displayOrder: item.displayOrder,
        }))
      );
    }

    // Insert junction records for projects
    if (projectAttachments.length > 0) {
      await tx.insert(tutorialProjects).values(
        projectAttachments.map(item => ({
          tutorialId: tutorialId,
          projectId: item.id,
          displayOrder: item.displayOrder,
        }))
      );
    }

    // Insert junction records for assignments
    if (assignmentAttachments.length > 0) {
      await tx.insert(tutorialAssignments).values(
        assignmentAttachments.map(item => ({
          tutorialId: tutorialId,
          assignmentId: item.id,
          displayOrder: item.displayOrder,
        }))
      );
    }

    return {
      ...updatedTutorial,
      attachments: tutorialData.attachments,
    };
  });
}

// Get tutorial with all attachments
export async function getTutorialWithAttachments(
  tutorialId: string
): Promise<TutorialWithAttachments | null> {
  // Get the tutorial
  const [foundTutorial] = await db
    .select()
    .from(tutorial)
    .where(eq(tutorial.id, tutorialId));

  if (!foundTutorial) {
    return null;
  }

  // Get all attachments
  const attachments: AttachmentItem[] = [];

  // Get materials
  const materialResults = await db
    .select({
      id: userMaterials.id,
      title: userMaterials.title,
      description: userMaterials.description,
      displayOrder: tutorialMaterials.displayOrder,
      type: userMaterials.type,
      url: userMaterials.url,
    })
    .from(tutorialMaterials)
    .innerJoin(userMaterials, eq(tutorialMaterials.materialId, userMaterials.id))
    .where(eq(tutorialMaterials.tutorialId, tutorialId));

  attachments.push(...materialResults.map(m => ({
    id: m.id,
    type: 'material' as const,
    title: m.title,
    description: m.description,
    displayOrder: m.displayOrder || 0,
    metadata: {
      url: m.url ?? undefined,
      materialType: m.type,
    },
  })));

  // Get projects
  const projectResults = await db
    .select({
      id: project.id,
      title: project.title,
      description: project.description,
      displayOrder: tutorialProjects.displayOrder,
      jsonData: project.jsonData,
    })
    .from(tutorialProjects)
    .innerJoin(project, eq(tutorialProjects.projectId, project.id))
    .where(eq(tutorialProjects.tutorialId, tutorialId));

  attachments.push(...projectResults.map(p => ({
    id: p.id,
    type: 'project' as const,
    title: p.title,
    description: p.description,
    displayOrder: p.displayOrder || 0,
    metadata: {
      jsonData: (p.jsonData as object | undefined) ?? undefined,
    },
  })));

  // Get assignments
  const assignmentResults = await db
    .select({
      id: userAssignments.id,
      title: userAssignments.title,
      description: userAssignments.description,
      displayOrder: tutorialAssignments.displayOrder,
      instructions: userAssignments.instructions,
      dueDate: userAssignments.dueDate,
      responseType: userAssignments.responseType,
    })
    .from(tutorialAssignments)
    .innerJoin(userAssignments, eq(tutorialAssignments.assignmentId, userAssignments.id))
    .where(eq(tutorialAssignments.tutorialId, tutorialId));

  attachments.push(...assignmentResults.map(a => ({
    id: a.id,
    type: 'assignment' as const,
    title: a.title,
    description: a.description,
    displayOrder: a.displayOrder || 0,
    metadata: {
      instructions: a.instructions,
      dueDate: a.dueDate?.toISOString(),
      responseType: a.responseType,
    },
  })));

  // Sort attachments by display order
  attachments.sort((a, b) => a.displayOrder - b.displayOrder);

  return {
    ...foundTutorial,
    attachments,
  };
}

// Get tutorials by user (supports new usedBy field)
export async function getTutorialsByUser(
  userId: string,
  includePublic = false
): Promise<Tutorial[]> {
  if (includePublic) {
    return db
      .select()
      .from(tutorial)
      .where(
        and(
          or(
            eq(tutorial.createdBy, userId),
            eq(tutorial.usedBy, userId)
          ),
          eq(tutorial.isPublic, true)
        )
      )
      .orderBy(desc(tutorial.updatedAt));
  }

  return db
    .select()
    .from(tutorial)
    .where(
      or(
        eq(tutorial.createdBy, userId),
        eq(tutorial.usedBy, userId)
      )
    )
    .orderBy(desc(tutorial.updatedAt));
}

// Import tutorial (create copy with all attachments)
export async function importTutorial(
  originalTutorialId: string,
  userId: string
): Promise<TutorialWithAttachments> {
  return await db.transaction(async (tx) => {
    // 1. Get original tutorial
    const [originalTutorial] = await tx
      .select()
      .from(tutorial)
      .where(eq(tutorial.id, originalTutorialId));

    if (!originalTutorial || !originalTutorial.isPublic) {
      throw new Error('Tutorial not found or not public');
    }

    // 2. Create new tutorial copy
    const [newTutorial] = await tx
      .insert(tutorial)
      .values({
        title: `${originalTutorial.title} (Copy)`,
        description: originalTutorial.description,
        tags: originalTutorial.tags,
        isPublic: false,
        createdBy: userId,
        updatedBy: userId,
        usedBy: userId,
        usedAt: new Date(),
      })
      .returning();

    // 3. Copy attached materials
    const originalMaterials = await tx
      .select({
        material: userMaterials,
        displayOrder: tutorialMaterials.displayOrder,
      })
      .from(tutorialMaterials)
      .innerJoin(userMaterials, eq(tutorialMaterials.materialId, userMaterials.id))
      .where(eq(tutorialMaterials.tutorialId, originalTutorialId));

    const copiedAttachments: AttachmentItem[] = [];

    for (const { material, displayOrder } of originalMaterials) {
      const [newMaterial] = await tx
        .insert(userMaterials)
        .values({
          title: material.title,
          description: material.description,
          type: material.type,
          url: material.url,
          content: material.content,
          metadata: material.metadata,
          isPublic: false,
          createdBy: userId,
          updatedBy: userId,
          usedBy: userId,
          usedAt: new Date(),
        })
        .returning();

      await tx.insert(tutorialMaterials).values({
        tutorialId: newTutorial.id,
        materialId: newMaterial.id,
        displayOrder: displayOrder,
      });

      copiedAttachments.push({
        id: newMaterial.id,
        type: 'material',
        title: newMaterial.title,
        description: newMaterial.description,
        displayOrder: displayOrder || 0,
        metadata: {
          url: newMaterial.url ?? undefined,
          materialType: newMaterial.type,
        },
      });
    }

    // 4. Copy attached projects
    const originalProjects = await tx
      .select({
        project: project,
        displayOrder: tutorialProjects.displayOrder,
      })
      .from(tutorialProjects)
      .innerJoin(project, eq(tutorialProjects.projectId, project.id))
      .where(eq(tutorialProjects.tutorialId, originalTutorialId));

    for (const { project: proj, displayOrder } of originalProjects) {
      const [newProject] = await tx
        .insert(project)
        .values({
          title: proj.title,
          description: proj.description,
          jsonData: proj.jsonData,
          origJsonData: proj.origJsonData,
          isPublic: false,
          createdBy: userId,
          updatedBy: userId,
          usedBy: userId,
          usedAt: new Date(),
        })
        .returning();

      await tx.insert(tutorialProjects).values({
        tutorialId: newTutorial.id,
        projectId: newProject.id,
        displayOrder: displayOrder,
      });

      copiedAttachments.push({
        id: newProject.id,
        type: 'project',
        title: newProject.title,
        description: newProject.description,
        displayOrder: displayOrder || 0,
        metadata: {
          jsonData: (newProject.jsonData as object | undefined) ?? undefined,
        },
      });
    }

    // 5. Copy attached assignments
    const originalAssignments = await tx
      .select({
        assignment: userAssignments,
        displayOrder: tutorialAssignments.displayOrder,
      })
      .from(tutorialAssignments)
      .innerJoin(userAssignments, eq(tutorialAssignments.assignmentId, userAssignments.id))
      .where(eq(tutorialAssignments.tutorialId, originalTutorialId));

    for (const { assignment, displayOrder } of originalAssignments) {
      const [newAssignment] = await tx
        .insert(userAssignments)
        .values({
          title: assignment.title,
          description: assignment.description,
          instructions: assignment.instructions,
          responseType: assignment.responseType,
          dueDate: assignment.dueDate,
          metadata: assignment.metadata,
          isPublic: false,
          createdBy: userId,
          updatedBy: userId,
          usedBy: userId,
          usedAt: new Date(),
        })
        .returning();

      await tx.insert(tutorialAssignments).values({
        tutorialId: newTutorial.id,
        assignmentId: newAssignment.id,
        displayOrder: displayOrder,
      });

      copiedAttachments.push({
        id: newAssignment.id,
        type: 'assignment',
        title: newAssignment.title,
        description: newAssignment.description,
        displayOrder: displayOrder || 0,
        metadata: {
          instructions: newAssignment.instructions,
          dueDate: newAssignment.dueDate?.toISOString(),
          responseType: newAssignment.responseType,
        },
      });
    }

    // Sort attachments by display order
    copiedAttachments.sort((a, b) => a.displayOrder - b.displayOrder);

    return {
      ...newTutorial,
      attachments: copiedAttachments,
    };
  });
}

// Enhanced search that includes usedBy field
export async function searchUserTutorials(
  userId: string,
  searchTerm: string
): Promise<Tutorial[]> {
  const results = await db
    .select()
    .from(tutorial)
    .where(
      or(
        eq(tutorial.createdBy, userId),
        eq(tutorial.usedBy, userId)
      )
    );

  return results.filter(
    (t) =>
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.tags && t.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())))
  );
}

// Legacy functions maintained for backward compatibility
export async function createTutorial(newTutorial: NewTutorial): Promise<Tutorial> {
  const [createdTutorial] = await db
    .insert(tutorial)
    .values(newTutorial)
    .returning();
  return createdTutorial;
}

export async function getTutorialById(id: string): Promise<Tutorial | null> {
  const [foundTutorial] = await db
    .select()
    .from(tutorial)
    .where(eq(tutorial.id, id));
  return foundTutorial || null;
}

export async function getPublicTutorials(
  limit = 50,
  offset = 0
): Promise<Tutorial[]> {
  return db
    .select()
    .from(tutorial)
    .where(eq(tutorial.isPublic, true))
    .orderBy(desc(tutorial.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function updateTutorial(
  id: string,
  updates: Partial<NewTutorial> & { updatedBy: string }
): Promise<Tutorial | null> {
  const [updatedTutorial] = await db
    .update(tutorial)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(tutorial.id, id))
    .returning();

  return updatedTutorial || null;
}

export async function deleteTutorial(id: string): Promise<boolean> {
  const result = await db.delete(tutorial).where(eq(tutorial.id, id));
  return result.rowCount !== null && result.rowCount > 0;
}

export async function isTutorialOwner(
  tutorialId: string,
  userId: string
): Promise<boolean> {
  const [result] = await db
    .select({ id: tutorial.id })
    .from(tutorial)
    .where(
      and(
        eq(tutorial.id, tutorialId),
        or(
          eq(tutorial.createdBy, userId),
          eq(tutorial.usedBy, userId)
        )
      )
    );

  return !!result;
}

export async function searchTutorials(
  searchTerm: string,
  userId?: string,
  publicOnly = false
): Promise<Tutorial[]> {
  let query = db.select().from(tutorial);

  if (publicOnly) {
    query = query.where(eq(tutorial.isPublic, true)) as typeof query;
  } else if (userId) {
    query = query.where(
      or(
        eq(tutorial.createdBy, userId),
        eq(tutorial.usedBy, userId)
      )
    ) as typeof query;
  }

  const results = await query;

  return results.filter(
    (t) =>
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.tags && t.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())))
  );
}

export async function getRecentTutorials(
  userId: string,
  limit = 10
): Promise<Tutorial[]> {
  return db
    .select()
    .from(tutorial)
    .where(
      or(
        eq(tutorial.createdBy, userId),
        eq(tutorial.usedBy, userId)
      )
    )
    .orderBy(desc(tutorial.updatedAt))
    .limit(limit);
}

export async function getTutorialsByTags(
  tags: string[],
  userId?: string,
  publicOnly = false
): Promise<Tutorial[]> {
  let query = db.select().from(tutorial);

  if (publicOnly) {
    query = query.where(eq(tutorial.isPublic, true)) as typeof query;
  } else if (userId) {
    query = query.where(
      or(
        eq(tutorial.createdBy, userId),
        eq(tutorial.usedBy, userId)
      )
    ) as typeof query;
  }

  const results = await query;

  return results.filter(
    (t) => t.tags && t.tags.some(tag => tags.includes(tag))
  );
}

// Export types
export type { Tutorial, NewTutorial };