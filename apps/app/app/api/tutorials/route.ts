import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  createTutorial,
  createTutorialWithAttachments,
  getPublicTutorials,
  getTutorialsByUser,
  getRecentTutorials,
  searchTutorials,
  getTutorialsByTags,
  importTutorial,
  type NewTutorial,
  type TutorialFormState,
} from '@/lib/db/operations/tutorial';

// GET /api/tutorials - Fetch tutorials
// Query params:
//   ?type=public&limit=50&offset=0 - Fetch public tutorials (default)
//   ?type=user - Fetch user's tutorials
//   ?type=recent&limit=10 - Fetch recent tutorials
//   ?type=search&q=... - Search tutorials
//   ?type=tags&tags=tag1,tag2 - Search by tags
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'public';

    const session = await getServerSession(authOptions);

    // Fetch public tutorials
    if (type === 'public') {
      const limit = parseInt(searchParams.get('limit') || '50', 10);
      const offset = parseInt(searchParams.get('offset') || '0', 10);

      const tutorials = await getPublicTutorials(limit, offset);
      return NextResponse.json({ tutorials });
    }

    // Fetch user's tutorials (requires auth)
    if (type === 'user') {
      if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const includePublic = searchParams.get('includePublic') === 'true';
      const tutorials = await getTutorialsByUser(session.user.id, includePublic);
      return NextResponse.json({ tutorials });
    }

    // Fetch recent tutorials (requires auth)
    if (type === 'recent') {
      if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const limit = parseInt(searchParams.get('limit') || '10', 10);
      const tutorials = await getRecentTutorials(session.user.id, limit);
      return NextResponse.json({ tutorials });
    }

    // Search tutorials
    if (type === 'search') {
      const searchTerm = searchParams.get('q') || '';
      const publicOnly = searchParams.get('publicOnly') === 'true';
      const userId = publicOnly ? undefined : session?.user?.id;

      if (!publicOnly && !userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const tutorials = await searchTutorials(searchTerm, userId, publicOnly);
      return NextResponse.json({ tutorials });
    }

    // Search by tags
    if (type === 'tags') {
      const tagsParam = searchParams.get('tags') || '';
      const tags = tagsParam.split(',').filter((tag) => tag.length > 0);
      const publicOnly = searchParams.get('publicOnly') === 'true';
      const userId = publicOnly ? undefined : session?.user?.id;

      if (!publicOnly && !userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const tutorials = await getTutorialsByTags(tags, userId, publicOnly);
      return NextResponse.json({ tutorials });
    }

    // Default: fetch public tutorials
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const tutorials = await getPublicTutorials(limit, offset);
    return NextResponse.json({ tutorials });
  } catch (error) {
    console.error('Error fetching tutorials:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tutorials' },
      { status: 500 }
    );
  }
}

// POST /api/tutorials - Create new tutorial
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Check if this is a new-style tutorial with attachments
    if (body.attachments && Array.isArray(body.attachments)) {
      const tutorialData: TutorialFormState = body;

      // Validate minimum attachment requirement
      if (tutorialData.attachments.length === 0) {
        return NextResponse.json(
          { error: 'Tutorial must have at least 1 attachment' },
          { status: 400 }
        );
      }

      const newTutorial = await createTutorialWithAttachments(
        tutorialData,
        session.user.id
      );

      return NextResponse.json({ tutorial: newTutorial }, { status: 201 });
    } else {
      // Legacy tutorial creation (backward compatibility)
      const tutorialData: Omit<NewTutorial, 'createdBy' | 'updatedBy'> = body;

      const newTutorial = await createTutorial({
        ...tutorialData,
        createdBy: session.user.id,
        updatedBy: session.user.id,
      });

      return NextResponse.json({ tutorial: newTutorial }, { status: 201 });
    }
  } catch (error) {
    console.error('Error creating tutorial:', error);

    // Handle validation errors specifically
    if (error instanceof Error && error.message.includes('must have at least 1 attachment')) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create tutorial' },
      { status: 500 }
    );
  }
}
