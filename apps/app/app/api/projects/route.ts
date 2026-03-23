import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  createProject,
  getProjectsByUser,
  getPublicProjects,
  getRecentProjects,
  searchProjects,
  type NewProject,
} from '@/lib/db';

// GET /api/projects - Fetch projects
// Query params:
//   ?type=user - Fetch user's projects (default)
//   ?type=public&limit=50&offset=0 - Fetch public projects
//   ?type=recent&limit=10 - Fetch recent projects
//   ?type=search&q=... - Search projects
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'user';

    const session = await getServerSession(authOptions);

    // Fetch public projects
    if (type === 'public') {
      const limit = parseInt(searchParams.get('limit') || '50', 10);
      const offset = parseInt(searchParams.get('offset') || '0', 10);

      const projects = await getPublicProjects(limit, offset);
      return NextResponse.json({ projects });
    }

    // Fetch recent projects (requires auth)
    if (type === 'recent') {
      if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const limit = parseInt(searchParams.get('limit') || '10', 10);
      const projects = await getRecentProjects(session.user.id, limit);
      return NextResponse.json({ projects });
    }

    // Search projects
    if (type === 'search') {
      const searchTerm = searchParams.get('q') || '';
      const publicOnly = searchParams.get('publicOnly') === 'true';
      const userId = publicOnly ? undefined : session?.user?.id;

      if (!publicOnly && !userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const projects = await searchProjects(searchTerm, userId, publicOnly);
      return NextResponse.json({ projects });
    }

    // Default: Fetch user's projects
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const projects = await getProjectsByUser(session.user.id);
    return NextResponse.json({ projects });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

// POST /api/projects - Create new project
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const projectData: Omit<NewProject, 'createdBy' | 'updatedBy'> = body;

    const newProject = await createProject({
      ...projectData,
      createdBy: session.user.id,
      updatedBy: session.user.id,
    });

    return NextResponse.json({ project: newProject }, { status: 201 });
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}
