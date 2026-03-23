import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getClassPostById,
  updateClassPost,
  deleteClassPost,
  isClassTeacher,
  type NewClassPost,
} from '@/lib/db';

// PUT /api/classes/[id]/posts/[postId] - Update post
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: classId, postId } = await params;

    // Check if user is a teacher in the class
    const isTeacher = await isClassTeacher(classId, session.user.id);
    if (!isTeacher) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if post exists and belongs to this class
    const existingPost = await getClassPostById(postId);
    if (!existingPost || existingPost.classId !== classId) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const body = await request.json();

    const updates: Partial<Omit<NewClassPost, 'classId' | 'createdBy'>> = {};

    // Only include provided fields in updates
    if (body.title !== undefined) {
      if (!body.title.trim()) {
        return NextResponse.json(
          { error: 'Post title cannot be empty' },
          { status: 400 }
        );
      }
      updates.title = body.title.trim();
    }

    if (body.content !== undefined) {
      if (!body.content.trim()) {
        return NextResponse.json(
          { error: 'Post content cannot be empty' },
          { status: 400 }
        );
      }
      updates.content = body.content.trim();
    }

    const updatedPost = await updateClassPost(postId, updates);

    if (!updatedPost) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    return NextResponse.json({ post: updatedPost });
  } catch (error) {
    console.error('Error updating post:', error);
    return NextResponse.json(
      { error: 'Failed to update post' },
      { status: 500 }
    );
  }
}

// DELETE /api/classes/[id]/posts/[postId] - Delete post
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: classId, postId } = await params;

    // Check if user is a teacher in the class
    const isTeacher = await isClassTeacher(classId, session.user.id);
    if (!isTeacher) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if post exists and belongs to this class
    const existingPost = await getClassPostById(postId);
    if (!existingPost || existingPost.classId !== classId) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const deleted = await deleteClassPost(postId);

    if (!deleted) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting post:', error);
    return NextResponse.json(
      { error: 'Failed to delete post' },
      { status: 500 }
    );
  }
}