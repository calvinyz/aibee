import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getTutorialMaterials,
  addMaterialToTutorial,
  isTutorialOwner,
  isUserMaterialOwner,
} from '@/lib/db';

// GET /api/tutorials/[id]/materials - Get materials attached to tutorial
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id: tutorialId } = await params;

    // For public tutorials, anyone can view materials
    // For private tutorials, only the owner can view materials
    if (session?.user?.id) {
      const isOwner = await isTutorialOwner(tutorialId, session.user.id);
      if (!isOwner) {
        // Check if tutorial is public - this would require fetching the tutorial
        // For now, assume if user is not owner, they can't access materials
        // This could be enhanced to check tutorial.isPublic
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const materials = await getTutorialMaterials(tutorialId);
    return NextResponse.json({ materials });
  } catch (error) {
    console.error('Error fetching tutorial materials:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tutorial materials' },
      { status: 500 }
    );
  }
}

// POST /api/tutorials/[id]/materials - Attach material to tutorial
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: tutorialId } = await params;

    // Check if user owns the tutorial
    const isTutorialOwnerResult = await isTutorialOwner(tutorialId, session.user.id);
    if (!isTutorialOwnerResult) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.materialId) {
      return NextResponse.json(
        { error: 'materialId is required' },
        { status: 400 }
      );
    }

    // Check if user owns the material or if the material is public
    const isMaterialOwnerResult = await isUserMaterialOwner(body.materialId, session.user.id);
    // TODO: Also allow public materials - would need to check material.isPublic
    if (!isMaterialOwnerResult) {
      return NextResponse.json(
        { error: 'You can only attach materials you own or public materials' },
        { status: 403 }
      );
    }

    const tutorialMaterial = await addMaterialToTutorial(
      tutorialId,
      body.materialId,
      body.displayOrder
    );

    return NextResponse.json({ tutorialMaterial }, { status: 201 });
  } catch (error) {
    console.error('Error attaching material to tutorial:', error);
    return NextResponse.json(
      { error: 'Failed to attach material to tutorial' },
      { status: 500 }
    );
  }
}