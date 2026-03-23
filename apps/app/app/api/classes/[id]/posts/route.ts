import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getPostsByClass,
  createClassPost,
  isClassMember,
  isClassTeacher,
  type NewClassPost,
} from '@/lib/db';

// GET /api/classes/[id]/posts - Get posts for a class
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: classId } = await params;

    // Check if user is a member of the class
    const isMember = await isClassMember(classId, session.user.id);
    if (!isMember) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const posts = await getPostsByClass(classId);

    return NextResponse.json({ posts });
  } catch (error) {
    console.error('Error fetching class posts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch class posts' },
      { status: 500 }
    );
  }
}

// POST /api/classes/[id]/posts - Create new post
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: classId } = await params;

    // Check if user is a teacher in the class
    const isTeacher = await isClassTeacher(classId, session.user.id);
    if (!isTeacher) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.title || !body.title.trim()) {
      return NextResponse.json(
        { error: 'Post title is required' },
        { status: 400 }
      );
    }

    if (!body.content || !body.content.trim()) {
      return NextResponse.json(
        { error: 'Post content is required' },
        { status: 400 }
      );
    }

    const postData: NewClassPost = {
      classId,
      createdBy: session.user.id,
      title: body.title.trim(),
      content: body.content.trim(),
    };

    const newPost = await createClassPost(postData);

    return NextResponse.json({ post: newPost }, { status: 201 });
  } catch (error) {
    console.error('Error creating class post:', error);
    return NextResponse.json(
      { error: 'Failed to create class post' },
      { status: 500 }
    );
  }
}