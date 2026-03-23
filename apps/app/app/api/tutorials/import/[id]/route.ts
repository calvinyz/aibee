import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  importTutorial,
  getTutorialById,
} from '@/lib/db/operations/tutorial';

// POST /api/tutorials/import/[id] - Import public tutorial as copy
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: originalTutorialId } = await params;

    // First, verify the tutorial exists and is public
    const originalTutorial = await getTutorialById(originalTutorialId);
    if (!originalTutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    if (!originalTutorial.isPublic) {
      return NextResponse.json({ error: 'Tutorial is not public' }, { status: 403 });
    }

    // Import the tutorial
    const importedTutorial = await importTutorial(
      originalTutorialId,
      session.user.id
    );

    return NextResponse.json({
      tutorial: importedTutorial,
      message: 'Tutorial imported successfully'
    }, { status: 201 });
  } catch (error) {
    console.error('Error importing tutorial:', error);

    // Handle specific error messages
    if (error instanceof Error) {
      if (error.message.includes('Tutorial not found or not public')) {
        return NextResponse.json(
          { error: 'Tutorial not found or not public' },
          { status: 404 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Failed to import tutorial' },
      { status: 500 }
    );
  }
}