import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  joinClassWithSetup,
} from '@/lib/db';

// POST /api/classes/join - Join a class using class code with automated workspace setup
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Validate class code
    if (!body.classCode || typeof body.classCode !== 'string') {
      return NextResponse.json(
        { error: 'Class code is required' },
        { status: 400 }
      );
    }

    const classCode = body.classCode.trim().toUpperCase();

    // Validate class code format (8 characters, alphanumeric)
    if (!/^[A-Z0-9]{8}$/.test(classCode)) {
      return NextResponse.json(
        { error: 'Invalid class code format. Must be 8 alphanumeric characters.' },
        { status: 400 }
      );
    }

    try {
      // Join class with automated setup
      const result = await joinClassWithSetup(classCode, session.user.id);

      return NextResponse.json({
        success: true,
        class: result.class,
        duplicatedProjects: result.duplicatedProjects,
        createdSubmissions: result.createdSubmissions,
        message: `Successfully joined ${result.class.title}! ` +
                `Set up ${result.duplicatedProjects} project copies and ` +
                `${result.createdSubmissions} assignment submissions.`
      }, { status: 201 });

    } catch (error: any) {
      // Handle specific join errors
      if (error.message === 'Class not found') {
        return NextResponse.json(
          { error: 'Invalid class code. Please check the code and try again.' },
          { status: 404 }
        );
      }

      if (error.message === 'Already a member of this class') {
        return NextResponse.json(
          { error: 'You are already a member of this class.' },
          { status: 409 }
        );
      }

      throw error; // Re-throw unexpected errors
    }

  } catch (error) {
    console.error('Error joining class:', error);
    return NextResponse.json(
      { error: 'Failed to join class. Please try again.' },
      { status: 500 }
    );
  }
}