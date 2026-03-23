import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getClassMembers,
  addClassMember,
  isClassMember,
  isClassTeacher,
  type NewClassMember,
} from '@/lib/db';

// GET /api/classes/[id]/members - Get class members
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

    const members = await getClassMembers(classId);

    return NextResponse.json({ members });
  } catch (error) {
    console.error('Error fetching class members:', error);
    return NextResponse.json(
      { error: 'Failed to fetch class members' },
      { status: 500 }
    );
  }
}

// POST /api/classes/[id]/members - Add member to class (teachers only)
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
    if (!body.userId || !body.role) {
      return NextResponse.json(
        { error: 'userId and role are required' },
        { status: 400 }
      );
    }

    // Validate role
    if (!['teacher', 'student'].includes(body.role)) {
      return NextResponse.json(
        { error: 'Role must be either "teacher" or "student"' },
        { status: 400 }
      );
    }

    // Check if user is already a member
    const existingMember = await isClassMember(classId, body.userId);
    if (existingMember) {
      return NextResponse.json(
        { error: 'User is already a member of this class' },
        { status: 409 }
      );
    }

    const memberData: NewClassMember = {
      classId,
      userId: body.userId,
      role: body.role,
    };

    const newMember = await addClassMember(memberData);

    return NextResponse.json({ member: newMember }, { status: 201 });
  } catch (error) {
    console.error('Error adding class member:', error);
    return NextResponse.json(
      { error: 'Failed to add class member' },
      { status: 500 }
    );
  }
}