import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/options';
import {
  getDirectory,
  createOrUpdateJupyterFile,
  readJupyterFile,
  listDirectory,
} from '@/lib/jupyter';

// GET /api/jupyter/files - Get directory or read file or list directory
// Query params:
//   ?action=directory&subPath=... - Get or create directory
//   ?action=read&filename=...&subPath=... - Read file
//   ?action=list&subPath=... - List directory
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const subPath = searchParams.get('subPath') || undefined;

    // Get or create directory
    if (action === 'directory') {
      const userPath = session.user.id;
      const fullPath = subPath ? `${userPath}/${subPath}` : userPath;
      const directory = await getDirectory(fullPath);
      return NextResponse.json({ path: directory });
    }

    // Read file
    if (action === 'read') {
      const filename = searchParams.get('filename');
      if (!filename) {
        return NextResponse.json(
          { error: 'Missing filename' },
          { status: 400 }
        );
      }

      // Validate filename
      if (filename.includes('..')) {
        return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
      }

      const userPath = session.user.id;
      const directory = subPath ? `${userPath}/${subPath}` : userPath;
      const filePath = `${directory}/${filename}`;

      const content = await readJupyterFile(filePath);
      return NextResponse.json({ content });
    }

    // List directory
    if (action === 'list') {
      const userPath = session.user.id;
      const directory = subPath ? `${userPath}/${subPath}` : userPath;

      const contents = await listDirectory(directory);
      const files = contents.map((item) => ({
        name: item.name,
        type: item.type,
        lastModified: item.last_modified,
      }));

      return NextResponse.json({ files });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error accessing files:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to access files',
      },
      { status: 500 }
    );
  }
}

// POST /api/jupyter/files - Create or update file
// Body: { filename: string, content: string, subPath?: string }
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { filename, content, subPath } = body;

    if (!filename || content === undefined) {
      return NextResponse.json(
        { error: 'Missing filename or content' },
        { status: 400 }
      );
    }

    // Validate filename
    if (filename.includes('..') || filename.includes('/')) {
      return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
    }

    const userPath = session.user.id;
    const directory = subPath ? `${userPath}/${subPath}` : userPath;

    const filePath = await createOrUpdateJupyterFile(directory, filename, content);
    return NextResponse.json({ path: filePath });
  } catch (error) {
    console.error('Error saving file:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to save file',
      },
      { status: 500 }
    );
  }
}
