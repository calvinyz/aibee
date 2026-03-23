import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  createUserMaterial,
  getUserMaterialsByUser,
  getPublicUserMaterials,
  searchUserMaterials,
  type NewUserMaterial,
} from '@/lib/db';

// GET /api/materials - Fetch materials
// Query params:
//   ?type=video|image|web_link|document - Filter by material type
//   ?limit=50&offset=0 - Pagination
//   ?search=... - Search materials
//   ?public=true - Get public materials only
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const search = searchParams.get('search');
    const publicOnly = searchParams.get('public') === 'true';

    // Get public materials only
    if (publicOnly) {
      const materials = await getPublicUserMaterials(limit, offset);
      return NextResponse.json({ materials });
    }

    // All other operations require authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Search materials
    if (search) {
      const materials = await searchUserMaterials(session.user.id, search, type || undefined);
      return NextResponse.json({ materials });
    }

    // Get user's materials
    const materials = await getUserMaterialsByUser(session.user.id, type || undefined);
    return NextResponse.json({ materials });
  } catch (error) {
    console.error('Error fetching materials:', error);
    return NextResponse.json(
      { error: 'Failed to fetch materials' },
      { status: 500 }
    );
  }
}

// POST /api/materials - Create new material
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.title || !body.type) {
      return NextResponse.json(
        { error: 'Title and type are required' },
        { status: 400 }
      );
    }

    // Validate material type
    const validTypes = ['video', 'image', 'web_link', 'document'];
    if (!validTypes.includes(body.type)) {
      return NextResponse.json(
        { error: 'Invalid material type' },
        { status: 400 }
      );
    }

    // Validate URL for non-document types
    if (['video', 'image', 'web_link'].includes(body.type) && !body.url) {
      return NextResponse.json(
        { error: 'URL is required for this material type' },
        { status: 400 }
      );
    }

    // Validate content for document type
    if (body.type === 'document' && !body.content) {
      return NextResponse.json(
        { error: 'Content is required for document materials' },
        { status: 400 }
      );
    }

    const materialData: Omit<NewUserMaterial, 'createdBy' | 'updatedBy'> = {
      title: body.title,
      description: body.description || null,
      type: body.type,
      url: body.url || null,
      content: body.content || null,
      metadata: body.metadata || {},
      isPublic: Boolean(body.isPublic),
    };

    const newMaterial = await createUserMaterial({
      ...materialData,
      createdBy: session.user.id,
    });

    return NextResponse.json({ material: newMaterial }, { status: 201 });
  } catch (error) {
    console.error('Error creating material:', error);
    return NextResponse.json(
      { error: 'Failed to create material' },
      { status: 500 }
    );
  }
}