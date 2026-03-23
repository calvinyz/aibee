import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { createOrUpdateJupyterFile, getDirectory } from "@/lib/jupyter";

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse form data
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const projectId = formData.get("projectId") as string;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Read file content
    const content = await file.text();

    // Determine the subdirectory path
    // If projectId is provided, save to projects/{projectId}/
    // Otherwise save to user root directory
    const subPath = "data";

    // Validate filename
    if (!file.name || file.name.includes("..") || file.name.includes("/")) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    // Create user-specific directory path
    const userPath = session.user.id;
    const directory = subPath ? `${userPath}/${subPath}` : userPath;

    // Save the file using Jupyter API
    const path = await createOrUpdateJupyterFile(directory, file.name, content);

    // Return success response with file information
    return NextResponse.json({
      success: true,
      filename: file.name,
      path,
      size: file.size,
      type: file.type,
    });
  } catch (error) {
    console.error("Error uploading file:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to upload file",
      },
      { status: 500 }
    );
  }
}
