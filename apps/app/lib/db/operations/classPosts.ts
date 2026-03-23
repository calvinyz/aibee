import { eq, and, desc } from "drizzle-orm";
import {
  classPosts,
  appUser,
  type ClassPost,
  type NewClassPost,
  type User
} from "../schema";
import { db } from "..";

// Create a new class post
export async function createClassPost(data: NewClassPost): Promise<ClassPost> {
  const [createdPost] = await db
    .insert(classPosts)
    .values(data)
    .returning();

  return createdPost;
}

// Get posts for a class with author information
export async function getPostsByClass(
  classId: string,
  limit = 20,
  offset = 0
): Promise<(ClassPost & { author: User })[]> {
  const results = await db
    .select({
      id: classPosts.id,
      classId: classPosts.classId,
      title: classPosts.title,
      content: classPosts.content,
      createdBy: classPosts.createdBy,
      createdAt: classPosts.createdAt,
      updatedAt: classPosts.updatedAt,
      author: appUser,
    })
    .from(classPosts)
    .innerJoin(appUser, eq(classPosts.createdBy, appUser.id))
    .where(eq(classPosts.classId, classId))
    .orderBy(desc(classPosts.createdAt))
    .limit(limit)
    .offset(offset);

  return results;
}

// Get a single post by ID
export async function getClassPostById(id: string): Promise<ClassPost | null> {
  const [post] = await db
    .select()
    .from(classPosts)
    .where(eq(classPosts.id, id));

  return post || null;
}

// Update a class post
export async function updateClassPost(
  id: string,
  updates: Partial<Omit<NewClassPost, 'classId' | 'createdBy'>>
): Promise<ClassPost | null> {
  const [updatedPost] = await db
    .update(classPosts)
    .set({
      ...updates,
      updatedAt: new Date(),
    })
    .where(eq(classPosts.id, id))
    .returning();

  return updatedPost || null;
}

// Delete a class post
export async function deleteClassPost(id: string): Promise<boolean> {
  const result = await db.delete(classPosts).where(eq(classPosts.id, id));
  return result.rowCount !== null && result.rowCount > 0;
}

// Check if a user is the author of a post
export async function isPostAuthor(postId: string, userId: string): Promise<boolean> {
  const [result] = await db
    .select({ id: classPosts.id })
    .from(classPosts)
    .where(and(eq(classPosts.id, postId), eq(classPosts.createdBy, userId)));

  return !!result;
}

// Get recent posts across all classes for a user (based on their class memberships)
export async function getRecentPostsForUser(userId: string, limit = 10): Promise<(ClassPost & { author: User })[]> {
  // This would require joining with class memberships to get posts from user's classes
  // For now, we'll implement a simpler version that gets all recent posts
  // In a full implementation, this would filter by classes the user is a member of

  const results = await db
    .select({
      id: classPosts.id,
      classId: classPosts.classId,
      title: classPosts.title,
      content: classPosts.content,
      createdBy: classPosts.createdBy,
      createdAt: classPosts.createdAt,
      updatedAt: classPosts.updatedAt,
      author: appUser,
    })
    .from(classPosts)
    .innerJoin(appUser, eq(classPosts.createdBy, appUser.id))
    .orderBy(desc(classPosts.createdAt))
    .limit(limit);

  return results;
}

// Get post count for a class
export async function getPostCountByClass(classId: string): Promise<number> {
  const results = await db
    .select({ count: classPosts.id })
    .from(classPosts)
    .where(eq(classPosts.classId, classId));

  return results.length;
}

// Search posts within a class
export async function searchPostsInClass(
  classId: string,
  searchTerm: string,
  limit = 20
): Promise<(ClassPost & { author: User })[]> {
  const results = await db
    .select({
      id: classPosts.id,
      classId: classPosts.classId,
      title: classPosts.title,
      content: classPosts.content,
      createdBy: classPosts.createdBy,
      createdAt: classPosts.createdAt,
      updatedAt: classPosts.updatedAt,
      author: appUser,
    })
    .from(classPosts)
    .innerJoin(appUser, eq(classPosts.createdBy, appUser.id))
    .where(eq(classPosts.classId, classId))
    .orderBy(desc(classPosts.createdAt))
    .limit(limit);

  // Filter results by search term
  return results.filter(
    (post) =>
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.content.toLowerCase().includes(searchTerm.toLowerCase())
  );
}

// Export types for use in other modules
export type { ClassPost, NewClassPost };