import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { readJupyterFile } from "@/lib/jupyter";

function parseRelativePath(value: string | null): {
  filename: string | null;
  subPath?: string;
} {
  if (!value) {
    return { filename: null };
  }

  const normalized = value.replace(/^\/+|\/+$/g, "");
  if (!normalized) {
    return { filename: null };
  }

  const segments = normalized.split("/").filter(Boolean);
  if (segments.some((segment) => segment === "..")) {
    return { filename: null };
  }
  if (!segments.length) {
    return { filename: null };
  }

  const filename = segments.pop() ?? null;
  const subPath = segments.length ? segments.join("/") : undefined;
  return { filename, subPath };
}

function contentDisposition(filename: string): string {
  const sanitized = filename.replace(/"/g, "'");
  const encoded = encodeURIComponent(filename);
  return `attachment; filename="${sanitized}"; filename*=UTF-8''${encoded}`;
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const fileParam = searchParams.get("file");

    if (!fileParam) {
      return NextResponse.json(
        { error: "Missing file parameter" },
        { status: 400 }
      );
    }

    const { filename, subPath } = parseRelativePath(fileParam);

    const dataPath = subPath ? "data/" + subPath : "data";

    if (!filename) {
      return NextResponse.json(
        { error: "Invalid file parameter" },
        { status: 400 }
      );
    }

    // Validate filename
    if (filename.includes("..")) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    // Create user-specific file path
    const userPath = session.user.id;
    const directory = dataPath ? `${userPath}/${dataPath}` : userPath;
    const filePath = `${directory}/${filename}`;

    const content = await readJupyterFile(filePath);

    if (typeof content !== "string") {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const body = new TextEncoder().encode(content);
    const headers = new Headers();
    headers.set("Content-Type", "application/octet-stream");
    headers.set("Content-Disposition", contentDisposition(filename));

    return new NextResponse(body, { status: 200, headers });
  } catch (error) {
    console.error("Error downloading file:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to download file",
      },
      { status: 500 }
    );
  }
}
