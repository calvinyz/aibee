import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  updateProjectWithOriginal,
  isProjectOwner,
} from '@/lib/db';

// PATCH /api/projects/[id]/original - Save project with original state
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;

    // Check if user owns the project
    const isOwner = await isProjectOwner(projectId, session.user.id);
    if (!isOwner) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { jsonData, origJsonData } = body;

    if (!jsonData || !origJsonData) {
      return NextResponse.json(
        { error: 'Missing jsonData or origJsonData' },
        { status: 400 }
      );
    }

    const updatedProject = await updateProjectWithOriginal(
      projectId,
      jsonData,
      origJsonData,
      session.user.id
    );

    if (!updatedProject) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    return NextResponse.json({ project: updatedProject });
  } catch (error) {
    console.error('Error saving project with original:', error);
    return NextResponse.json(
      { error: 'Failed to save project' },
      { status: 500 }
    );
  }
}
