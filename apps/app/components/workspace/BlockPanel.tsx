"use client";

import { useEffect, useRef, useState } from "react";
import * as Blockly from "blockly";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { pythonGenerator } from "blockly/python";
import { Blockbox } from "@/lib/blockly/blockbox/blockbox";
import { toast } from "sonner";

import type { Block, Project, Category } from "@/lib/db/schema";

import {
  initializeBlocks,
  registerBlocks,
  isBlockRegistered,
} from "@/lib/blockly/blocks/register";
import { updateFlexBlockMessage } from "@/lib/blockly/blocks/flex_blocks";
import "@/lib/blockly/blocks/variables"; // Override variable generators for case sensitivity
import { mergePythonImports, sortPythonImports } from "@/lib/jupyter/utils";
import "@/lib/blockly/searchbox"; // Register custom toolbox categories
import {
  moveAllBlocksToBlockbox,
  captureCurrentWorkspaceState,
} from "@/lib/blockly/workspace-utils";
import { setCategoryColorMapping } from "@/lib/blockly/category-colors";

interface BlockPanelProps {
  pyCode?: (code: string) => void;
  onProjectChange?: (projectId: string | null) => void;
  highlightBlockId?: string | null;
  blocksToLoad?: any;
  projectToLoad?: any;
  onPyBlkCodeChange?: (pyBlkCode: string) => void;
}

/**
 * Helper function to extract block types from workspace JSON data
 */
function extractBlockTypesFromWorkspace(workspaceData: any): Set<string> {
  const blockTypes = new Set<string>();

  if (!workspaceData || typeof workspaceData !== "object") {
    return blockTypes;
  }

  // Recursive function to find all block types
  const findBlockTypes = (obj: any) => {
    if (!obj || typeof obj !== "object") return;

    // Check if this object has a 'type' and 'id'property (it's a block)
    if (
      obj.type &&
      obj.id &&
      typeof obj.type === "string" &&
      typeof obj.id === "string" &&
      obj.id.length === 20
    ) {
      blockTypes.add(obj.type);
    }

    // Recursively search in nested objects and arrays
    if (Array.isArray(obj)) {
      obj.forEach((item) => findBlockTypes(item));
    } else {
      Object.values(obj).forEach((value) => findBlockTypes(value));
    }
  };

  findBlockTypes(workspaceData);
  return blockTypes;
}

// Cache for all blocks to avoid repeated database fetches
// Note: Set to null to force refresh on next load
let allBlocksCache: Block[] | null = null;

/**
 * Clear the blocks cache to force fresh fetch from database
 */
export function clearBlocksCache() {
  allBlocksCache = null;
  console.log("Blocks cache cleared");
}

/**
 * Helper function to check if a value is empty or null
 */
function isEmptyValue(value: any): boolean {
  if (value === undefined || value === null) {
    return true;
  }
  if (typeof value === "string" && value.trim() === "") {
    return true;
  }
  if (Array.isArray(value) && value.length === 0) {
    return true;
  }
  if (typeof value === "object" && Object.keys(value).length === 0) {
    return true;
  }
  return false;
}

/**
 * Generate metadata tags for a block based on its data fields
 */
function generateBlockMetadata(block: Blockly.BlockSvg): string {
  const metadataLines: string[] = [];

  // Determine block type tag
  const isFlexBlock = block.type.startsWith("flex_");
  if (isFlexBlock) {
    metadataLines.push("#ab-flex");
  } else {
    metadataLines.push("#ab-block");
  }

  // Extract metadata from block data if available
  const blockData = (block as any).data || {};

  // Map data fields to metadata tags - conditionally include name for flex blocks only
  const fieldMappings: { [key: string]: string } = {};

  // Add name field only for flex blocks
  if (isFlexBlock) {
    fieldMappings.name = "#name";
    fieldMappings.blkInputs = "#inputs",
    fieldMappings.blkOutput = "#output",
    fieldMappings.outputVars = "#output-vars"
  }

  fieldMappings.description = "#description";

  Object.entries(fieldMappings).forEach(([dataField, metadataTag]) => {
    const value = blockData[dataField];
    if (!isEmptyValue(value)) {
      if (typeof value === "object") {
        metadataLines.push(`${metadataTag}: ${JSON.stringify(value)}`);
      } else {
        metadataLines.push(`${metadataTag}: ${value}`);
      }
    }
  });

  // For flex blocks only, also add current MSG field value as #message metadata
  if (isFlexBlock) {
    const msgField = block.getField('MSG');
    if (msgField) {
      const currentMessage = msgField.getValue();
      if (currentMessage && !isEmptyValue(currentMessage)) {
        // Add current field value as #message (this might differ from blk_message if updated dynamically)
        metadataLines.push(`#message: ${currentMessage}`);
      }
    }
  }

  // Handle contents object with nested fields
  if (blockData.contents && typeof blockData.contents === "object") {
    const contentMappings = {
      video: "#video",
      text: "#text",
      image: "#image",
      link: "#link",
    };

    // console.log("blockData.contents: ", blockData.contents);

    // Iterate through the content fields in the same order they appear in the JSON object
    Object.keys(blockData.contents).forEach((contentField) => {
      const metadataTag = contentMappings[contentField as keyof typeof contentMappings];
      if (metadataTag) {
        const value = blockData.contents[contentField];
        if (!isEmptyValue(value)) {
          // If value is an array, generate separate metadata for each item
          if (Array.isArray(value)) {
            value.forEach((item) => {
              if (!isEmptyValue(item)) {
                metadataLines.push(`${metadataTag}: ${item}`);
              }
            });
          } else {
            // Handle single value (for backward compatibility)
            metadataLines.push(`${metadataTag}: ${value}`);
          }
        }
      }
    });
  }

  return metadataLines.join("\n");
}

/**
 * Generate import block metadata from Python imports
 */
function generateImportBlockMetadata(pyImports: string[]): string {
  if (!pyImports || pyImports.length === 0) {
    return "";
  }

  const metadataLines: string[] = [];

  // Add import block type tag
  metadataLines.push("#ab-import");

  // Add the import statements
  pyImports.forEach((importStatement) => {
    metadataLines.push(importStatement);
  });

  return metadataLines.join("\n");
}

/**
 * Generate PyBlockCode from workspace blocks
 */
function generatePyBlockCode(workspace: Blockly.WorkspaceSvg): string {
  const topBlocks = workspace.getTopBlocks(true); // ordered = true
  const pyBlockCodeSections: string[] = [];

  // Collect imports from all blocks first
  const allBlocks = workspace.getAllBlocks(true);

  let pyImports = allBlocks
    .filter((blk) => blk.data && (blk.data as any).py_import)
    .map((blk) => (blk.data as any).py_import);

  // Remove duplicate imports
  pyImports = [...new Set(pyImports)];

  // Sort imports according to Python convention
  pyImports = sortPythonImports(pyImports);
  pyImports = mergePythonImports(pyImports);

  // Generate import block metadata if there are imports
  if (pyImports.length > 0) {
    const importMetadata = generateImportBlockMetadata(pyImports);
    if (importMetadata) {
      pyBlockCodeSections.push(importMetadata);
    }
  }

  topBlocks.forEach((block) => {
    // Generate metadata for this block
    const blockMetadata = generateBlockMetadata(block);

    // Generate Python code for this block
    const blockCode = pythonGenerator.blockToCode(block);
    let cleanedCode = "";

    if (Array.isArray(blockCode)) {
      cleanedCode = blockCode[0] || "";
    } else if (typeof blockCode === "string") {
      cleanedCode = blockCode;
    }

    // Clean up the code (remove None assignments and empty lines)
    const codeLines = cleanedCode
      .split("\n")
      .filter((line) => line.trim() && !line.endsWith(" = None"));

    if (codeLines.length > 0) {
      const finalCode = codeLines.join("\n");

      // Combine metadata and code
      const pyBlockCode = blockMetadata + "\n" + finalCode;
      pyBlockCodeSections.push(pyBlockCode);
    } else if (blockMetadata.trim()) {
      // Include blocks that have metadata but no code (e.g., comments or placeholders)
      pyBlockCodeSections.push(blockMetadata);
    }
  });

  return pyBlockCodeSections.join("\n\n"); // Empty line between blocks
}

/**
 * Helper function to ensure all blocks in workspace data are registered
 * This prevents "Invalid block definition" errors when loading projects
 */
async function ensureBlocksRegistered(workspaceData: any): Promise<void> {
  try {
    // Extract all block types from the workspace data
    const blockTypes = extractBlockTypesFromWorkspace(workspaceData);

    // Filter to only unregistered blocks
    const unregisteredBlockTypes = Array.from(blockTypes).filter(
      (blockType) => !isBlockRegistered(blockType)
    );

    if (unregisteredBlockTypes.length === 0) {
      return;
    }

    // Fetch ONLY the blocks we need from database (on-demand loading)
    // Use API route instead of server action for better performance
    try {
      const response = await fetch("/api/blocks/types", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ types: unregisteredBlockTypes }),
      });

      const { blocks: dbBlocks } = await response.json();

      if (dbBlocks.length > 0) {
        console.log(
          `Successfully fetched ${dbBlocks.length} blocks from database`
        );

        console.log(`Registering ${dbBlocks.length} blocks...`);

        // Register the fetched blocks
        registerBlocks(dbBlocks);

        console.log(`Successfully registered ${dbBlocks.length} blocks`);

        // Update cache with newly fetched blocks if cache exists
        // This allows subsequent loads to be faster
        if (allBlocksCache) {
          for (const blk of dbBlocks) {
            // Check if not already in cache
            if (
              !allBlocksCache.some((cached) => cached.blkType === blk.blkType)
            ) {
              allBlocksCache.push(blk);
            }
          }
          console.log(`Updated cache with ${dbBlocks.length} new blocks`);
        } else {
          // Initialize cache with just the blocks we need
          allBlocksCache = dbBlocks;
          console.log(`Initialized cache with ${dbBlocks.length} blocks`);
        }
      } else if (unregisteredBlockTypes.length > 0) {
        console.error(
          `Could not fetch required blocks from database:`,
          unregisteredBlockTypes
        );
        // Continue anyway - some blocks might be built-in or registered elsewhere
      }
    } catch (error) {
      console.error("Error fetching required blocks from database:", error);
      // Don't throw here - allow workspace to continue with whatever blocks are available
    }

    // Verify all blocks are now registered
    const stillUnregistered = unregisteredBlockTypes.filter(
      (blockType) => !isBlockRegistered(blockType)
    );

    if (stillUnregistered.length > 0) {
      console.error(
        `ERROR: ${stillUnregistered.length} blocks still not registered:`,
        stillUnregistered
      );
      throw new Error(
        `Failed to register all required blocks. Missing: ${stillUnregistered.join(
          ", "
        )}`
      );
    }

    console.log("All required blocks are now registered");
  } catch (error) {
    console.error("Error ensuring blocks registered:", error);
    // Re-throw to prevent loading workspace with missing blocks
    throw error;
  }
}

// Keep old function name for backward compatibility but redirect to new one
async function loadUnregisteredBlocks(workspaceData: any): Promise<void> {
  return ensureBlocksRegistered(workspaceData);
}

export default function BlockPanel({
  pyCode,
  onProjectChange,
  highlightBlockId,
  blocksToLoad,
  projectToLoad,
  onPyBlkCodeChange,
  }: BlockPanelProps) {
  const blocklyDiv = useRef<HTMLDivElement>(null);
  const workspace = useRef<Blockly.WorkspaceSvg | null>(null);
  const blockbox = useRef<Blockbox | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const currentProject = useRef<Project | null>(null);
  const { data: session } = useSession();
  const router = useRouter();
  const isSaving = useRef(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [projectLoading, setProjectLoading] = useState(false);
  const [projectTitle, setProjectTitle] = useState<string>("Untitled Project");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const lastPyCode = useRef<string>("");
  const pyCodeLines = useRef<string[]>([]);
  const blocklyInitialized = useRef(false);
  const previousHighlightedBlocks = useRef<Blockly.BlockSvg[]>([]);

  // Helper function to update all flex block messages after loading
  const updateAllFlexBlockMessages = (workspace: Blockly.WorkspaceSvg) => {
    const allBlocks = workspace.getAllBlocks();
    allBlocks.forEach((block: Blockly.Block) => {
      if (block.type.startsWith('flex_') && block.data && (block.data as any).blk_message) {
        // Update the flex block message field to display current blk_message
        updateFlexBlockMessage(workspace, block.type, (block.data as any).blk_message);
      }
    });
  };

  const updateWorkspace = async () => {
    if (!workspace.current) return;

    try {
      pythonGenerator.init(workspace.current);

      // Get all top-level blocks in order from top to bottom
      const topBlocks = workspace.current.getTopBlocks(true);

      // Collect imports from all blocks
      const allBlocks = workspace.current.getAllBlocks(true);
      let pyImports = allBlocks
        .filter((blk) => blk.data && (blk.data as any).py_import)
        .map((blk) => (blk.data as any).py_import);

      // Remove duplicate imports
      pyImports = [...new Set(pyImports)];

      // Sort imports according to Python convention
      pyImports = sortPythonImports(pyImports);
      pyImports = mergePythonImports(pyImports);

      // Generate code for each top-level block individually
      const blockMetadata: Array<{ code: string; blockId: string; contents?: any }> = [];

      // Build Python code as array of individual lines for pyCodeLines.current
      const pythonLines: string[] = [];

      // Add imports first
      if (pyImports.length > 0) {
        blockMetadata.push({
          code: pyImports.join("\n"),
          blockId: "imports",
        });
        // Add imports to pythonLines array
        pyImports.forEach((imp) => pythonLines.push(imp));
        pythonLines.push(""); // Empty line after imports
      }

      topBlocks.forEach((block) => {
        // Generate code for this block and all its children
        const blockCode = pythonGenerator.blockToCode(block);
        let code = "";

        if (Array.isArray(blockCode)) {
          code = blockCode[0] || "";
        } else if (typeof blockCode === "string") {
          code = blockCode;
        }

        // Clean up the code (remove None assignments)
        const lines = code
          .split("\n")
          .filter((line) => line.trim() && !line.endsWith(" = None"));

        // Extract contents data from block if available
        const blockData = (block as any).data || {};
        const contents = blockData.contents || null;

        // Include block if it has code OR contents
        if (lines.length > 0 || contents) {
          const cleanedCode = lines.length > 0 ? lines.join("\n") : "";

          blockMetadata.push({
            code: cleanedCode,
            blockId: block.id,
            contents: contents,
          });

          // Add individual lines to pythonLines array only if there's actual code
          if (lines.length > 0) {
            lines.forEach((line) => pythonLines.push(line));
          }
        }
      });

      // Combine imports and all code for the full Python code
      const currentPyCode = JSON.stringify(blockMetadata);

      // Only update pyCode if it has changed
      if (currentPyCode !== lastPyCode.current) {
        lastPyCode.current = currentPyCode;
        // Pass both code and metadata
        pyCode?.(currentPyCode);
        // Store the complete Python code as array of lines
        pyCodeLines.current = pythonLines;
      }

      // Generate PyBlockCode for tutorial editor
      if (onPyBlkCodeChange && workspace.current) {
        try {
          const pyBlkCode = generatePyBlockCode(workspace.current);
          onPyBlkCodeChange(pyBlkCode);
        } catch (error) {
          console.error("Error generating PyBlockCode:", error);
        }
      }

      // Save to database if we have a current project
      if (currentProject.current && session?.user?.id) {
        // Clear any existing timeout
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
        }

        // Set a new timeout to save after 2 seconds of inactivity
        saveTimeoutRef.current = setTimeout(() => {
          if (workspace.current && !isSaving.current) {
            isSaving.current = true;

            // Prepare workspace data for saving
            const workspaceJson = Blockly.serialization.workspaces.save(
              workspace.current
            );

            // Manually add blockbox contents to the workspace data
            if (blockbox.current && !("blockbox" in workspaceJson)) {
              // getContents() returns an array of JSON strings
              const blockboxContents = blockbox.current.getContents();
              (workspaceJson as any).blockbox = blockboxContents;
            }

            // Non-blocking background save: Use keepalive for reliability, no UI updates
            fetch(`/api/projects/${currentProject.current?.id}`, {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                jsonData: JSON.stringify(workspaceJson),
              }),
              keepalive: true, // Allow request to complete even if user navigates away
            })
              .catch(() => {
                // Silent failure for background saves - no UI feedback to avoid blocking
              })
              .finally(() => {
                isSaving.current = false;
              });
          }
        }, 2000);
      }
    } catch (error) {
      console.error("Error updating workspace:", error);
    }
  };

  // Fetch essential blocks and categories from server on component mount
  useEffect(() => {
    const loadBlocksAndCategoriesFromServer = async () => {
      try {
        setIsLoading(true);
        // Use API routes instead of server actions for better performance
        const [blocksRes, categoriesRes] = await Promise.all([
          fetch("/api/blocks?type=essential").then((r) => r.json()),
          fetch("/api/categories").then((r) => r.json()),
        ]);

        const categories = categoriesRes.categories || [];
        const blocks = blocksRes.blocks || [];

        setCategories(categories);
        setBlocks(blocks);

        // Update the global category color mapping for module blocks
        setCategoryColorMapping(categories);
      } catch (error) {
        console.error("Error loading blocks and categories:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadBlocksAndCategoriesFromServer();
  }, []);

  // Load or create project when workspace is ready and blocks are loaded
  useEffect(() => {
    const loadOrCreateProject = async () => {
      // Wait for workspace to be ready and blocks to be loaded
      if (!workspaceReady || isLoading) return;

      setProjectLoading(true);
      try {
        // Fetch user's projects using API route
        const response = await fetch("/api/projects");
        const { projects } = await response.json();

        if (projects && projects.length > 0) {
          // Load the most recently updated project
          const lastProject = projects[0]; // Already sorted by updatedAt desc
          currentProject.current = lastProject;
          onProjectChange?.(lastProject.id);
          setProjectTitle(lastProject.title || "Untitled Project");

          // Restore workspace data immediately since workspace is ready
          if (
            lastProject.jsonData &&
            Object.keys(lastProject.jsonData).length > 0 &&
            workspace.current
          ) {
            // Parse the JSON data if it's a string
            const workspaceData =
              typeof lastProject.jsonData === "string"
                ? JSON.parse(lastProject.jsonData)
                : lastProject.jsonData;

            // Load any unregistered blocks before loading the project
            loadUnregisteredBlocks(workspaceData).then(() => {
              // Delay loading to ensure workspace is fully rendered
              setTimeout(() => {
                if (workspace.current) {
                  try {
                    // Disable events during workspace loading to prevent multiple updateWorkspace calls
                    Blockly.Events.disable();

                    // Load the workspace
                    Blockly.serialization.workspaces.load(
                      workspaceData,
                      workspace.current
                    );

                    // Update flex block messages to reflect current blk_message data
                    updateAllFlexBlockMessages(workspace.current);

                    // Manually restore blockbox contents if present
                    if ("blockbox" in workspaceData && blockbox.current) {
                      const blockboxData = workspaceData.blockbox;
                      if (
                        Array.isArray(blockboxData) &&
                        blockboxData.length > 0
                      ) {
                        // Ensure all items are strings (they should be JSON strings)
                        const blockboxStrings = blockboxData.map((item) =>
                          typeof item === "string" ? item : JSON.stringify(item)
                        );
                        blockbox.current.setContents(blockboxStrings);
                      }
                    }
                  } catch (error) {
                    console.error("Error restoring workspace:", error);
                  } finally {
                    // Re-enable events and trigger single updateWorkspace call
                    Blockly.Events.enable();
                    updateWorkspace();
                  }
                }
              }, 100);
            });
          }
        } else {
          // Create a new project if user has none
          const now = new Date();
          const timestamp = now
            .toISOString()
            .replace(/[-:]/g, "")
            .replace("T", "")
            .slice(0, 14);

          const response = await fetch("/api/projects", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              title: `Project ${timestamp}`,
              description: "My first AIBEE project",
              jsonData: {},
              isPublic: false,
            }),
          });

          const { project, error } = await response.json();

          if (project && !error) {
            currentProject.current = project;
            onProjectChange?.(project.id);
            setProjectTitle(project.title || "Untitled Project");
            // Update workspace projectId if workspace exists
            if (workspace.current) {
              (workspace.current as any).projectId = project.id;
            }
          }
        }
      } catch (error) {
        console.error("Error loading/creating project:", error);
      } finally {
        setProjectLoading(false);
      }
    };

    loadOrCreateProject();
  }, [session, workspaceReady, isLoading]);

  // Handle New button click
  const handleNewProject = async () => {
    if (!workspace.current || !session?.user?.id) return;

    // Clear the workspace and blockbox
    workspace.current.clear();
    if (blockbox.current) {
      blockbox.current.empty();
    }

    // Create a new project
    const now = new Date();
    const timestamp = now
      .toISOString()
      .replace(/[-:]/g, "")
      .replace("T", "")
      .slice(0, 14);

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: `Project ${timestamp}`,
          description: "New AIBEE project",
          jsonData: {},
          isPublic: false,
        }),
      });

      const { project, error } = await response.json();

      if (project && !error) {
        currentProject.current = project;
        onProjectChange?.(project.id);
        setProjectTitle(project.title || "Untitled Project");
        // Update workspace projectId
        if (workspace.current) {
          (workspace.current as any).projectId = project.id;
        }
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
      }
    } catch (error) {
      console.error("Error creating new project:", error);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  };

  // Handle Open button click - redirect to Teach page Projects tab
  const handleOpenProject = () => {
    router.push("/teach?tab=projects");
  };

  // Handle project title update
  const handleProjectTitleUpdate = async (newTitle: string) => {
    if (currentProject.current && newTitle.trim()) {
      setProjectTitle(newTitle.trim());
      // Update title in database
      try {
        await fetch(`/api/projects/${currentProject.current.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: newTitle.trim() }),
        });
      } catch (error) {
        console.error("Failed to update project title:", error);
        toast.error("Failed to update project title");
      }
    }
  };



  const lastLoadedBlocksRef = useRef<string | null>(null);
  const lastLoadedProjectRef = useRef<string | null>(null);

  // Load blocks from chat when received
  useEffect(() => {
    if (blocksToLoad && workspace.current) {
      // Create a unique identifier for the blocks
      const blkToLoad = JSON.stringify(blocksToLoad);

      // Only load if these are different blocks than what we loaded last time
      if (lastLoadedBlocksRef.current === blkToLoad) {
        return; // Skip if we've already loaded these exact blocks
      }

      try {
        lastLoadedBlocksRef.current = blkToLoad;

        // Disable events during workspace loading to prevent multiple updateWorkspace calls
        Blockly.Events.disable();

        // Clear existing workspace
        workspace.current.clear();

        // Handle variable creation if needed
        if (blocksToLoad.variables && Array.isArray(blocksToLoad.variables)) {
          const existingVars = workspace.current.getAllVariables();
          existingVars.forEach((v: any) => {
            workspace.current!.deleteVariableById(v.getId());
          });

          blocksToLoad.variables.forEach((varObj: any) => {
            workspace.current!.createVariable(
              varObj.name,
              varObj.type || null,
              varObj.id || null
            );
          });
        }

        // Load the blocks
        Blockly.serialization.workspaces.load(blocksToLoad, workspace.current);

        // Update flex block messages to reflect current blk_message data
        updateAllFlexBlockMessages(workspace.current);

        // Arrange blocks nicely
        const allBlocks = workspace.current.getAllBlocks();
        if (allBlocks.length > 0) {
          allBlocks[0].moveBy(20, 20);
        }
        workspace.current.cleanUp();
      } catch (error) {
        console.error("Error loading blocks from chat:", error);
      } finally {
        // Re-enable events and trigger single updateWorkspace call
        Blockly.Events.enable();
        updateWorkspace();
      }
    }
  }, [blocksToLoad]);

  // Load project from TutorialEditor when received
  useEffect(() => {
    if (projectToLoad && workspace.current) {
      // Create a unique identifier for the project
      const projToLoad = JSON.stringify(projectToLoad);
      // Only load if this is a different project than what we loaded last time
      if (lastLoadedProjectRef.current === projToLoad) {
        return; // Skip if we've already loaded this exact project
      }

      try {
        lastLoadedProjectRef.current = projToLoad;

        // Disable events during workspace loading to prevent multiple updateWorkspace calls
        Blockly.Events.disable();

        // Clear current workspace
        workspace.current.clear();

        // Load variables first if they exist
        if (projectToLoad.variables && Array.isArray(projectToLoad.variables)) {
          const existingVars = workspace.current.getAllVariables();
          existingVars.forEach((v: any) => {
            workspace.current!.deleteVariableById(v.getId());
          });

          projectToLoad.variables.forEach((varInfo: any) => {
            if (varInfo.name && varInfo.id) {
              workspace.current!.createVariable(
                varInfo.name,
                varInfo.type || null,
                varInfo.id || null
              );
            }
          });
        }

        // Load the blocks
        Blockly.serialization.workspaces.load(projectToLoad, workspace.current);

        // Update flex block messages to reflect current blk_message data
        updateAllFlexBlockMessages(workspace.current);

        // Arrange blocks nicely
        const allBlocks = workspace.current.getAllBlocks();
        if (allBlocks.length > 0) {
          allBlocks[0].moveBy(20, 20);
        }
        workspace.current.cleanUp();
      } catch (error) {
        console.error("Error loading project from TutorialEditor:", error);
      } finally {
        // Re-enable events and trigger single updateWorkspace call
        Blockly.Events.enable();
        updateWorkspace();
      }
    }
  }, [projectToLoad]);

  // Define blocks when they are loaded (only once)
  useEffect(() => {
    if (blocks.length > 0 && !blocklyInitialized.current) {
      // Initialize all blocks (standard and database)
      initializeBlocks(blocks);

      // Mark that blocks have been initialized
      blocklyInitialized.current = true;
    }
  }, [blocks]);

  // Initialize Blockly workspace when both blocks and categories are loaded
  useEffect(() => {
    if (
      blocklyDiv.current &&
      blocks.length > 0 &&
      categories.length > 0 &&
      blocklyInitialized.current &&
      !workspace.current
    ) {
      // Build toolbox from category data
      const toolboxContents: any[] = [];

      // Create a map to group blocks by category
      const blocksByCategory: { [categoryName: string]: Block[] } = {};

      // Group blocks by their categories
      blocks.forEach((block) => {
        if (block.blkCategories && Array.isArray(block.blkCategories)) {
          block.blkCategories.forEach((categoryName) => {
            if (!blocksByCategory[categoryName]) {
              blocksByCategory[categoryName] = [];
            }
            blocksByCategory[categoryName].push(block);
          });
        }
      });

      // Add the custom search category at the top
      toolboxContents.push({
        kind: "searchBlocks",
        name: "Search Blocks",
        colour: "#dddddd",
        custom: "searchBlocks",
      });

      // Build toolbox categories from database categories
      categories.forEach((category) => {
        const categoryBlocks = blocksByCategory[category.name] || [];

        if (category.custom) {
          // Special handling for custom categories
          toolboxContents.push({
            kind: "category",
            name: category.displayName || category.name,
            colour: category.colour || "0",
            custom: category.custom,
          });
        } else {
          const contents: any[] = [];
          // Add blocks that belong to this category
          categoryBlocks.forEach((block) => {
            contents.push({
              kind: "block",
              type: block.blkType,
              colour: category.colour,
            });
          });

          toolboxContents.push({
            kind: "category",
            name: category.displayName || category.name,
            colour: category.colour || "0",
            contents: contents,
          });
        }
      });


      const toolbox = {
        kind: "categoryToolbox",
        contents: toolboxContents,
      };

      workspace.current = Blockly.inject(blocklyDiv.current, {
        toolbox: toolbox,
        grid: {
          spacing: 20,
          length: 3,
          colour: "#ccc",
          snap: true,
        },
        trashcan: true,
      });

      // Store project ID on workspace for blocks to access
      (workspace.current as any).projectId = currentProject.current?.id || null;

      // Initialize blockbox with context menu options
      blockbox.current = new Blockbox(workspace.current, {
        useFilledBlockboxImage: true,
        allowEmptyBlockboxOpen: true,
        contextMenu: {
          emptyBlockbox: true,
          removeFromBlockbox: true,
          copyToBlockbox: true,
          copyAllToBlockbox: true,
          pasteAllToBlockbox: true,
          disablePreconditionChecks: false,
        },
      });
      blockbox.current.init();

      // Add workspace change listener
      const changeListener = (event: Blockly.Events.Abstract) => {
        // Only save on certain event types to avoid too many logs
        const relevantEvents = [
          Blockly.Events.BLOCK_CREATE,
          Blockly.Events.BLOCK_DELETE,
          Blockly.Events.BLOCK_MOVE,
          Blockly.Events.BLOCK_CHANGE,
          "blockbox_change", // Listen for blockbox content changes
        ];

        if (relevantEvents.includes(event.type as any)) {
          // Call updateWorkspace asynchronously
          updateWorkspace().catch((error) => {
            console.error("Error in change listener:", error);
          });
        }
      };

      workspace.current.addChangeListener(changeListener);

      const onResize = () => {
        Blockly.svgResize(workspace.current!);
      };
      window.addEventListener("resize", onResize);

      // Mark workspace as ready
      setWorkspaceReady(true);

      return () => {
        if (blockbox.current) {
          blockbox.current.dispose();
          blockbox.current = null;
        }
        if (workspace.current) {
          workspace.current.removeChangeListener(changeListener);
          workspace.current.dispose();
          workspace.current = null;
        }
        window.removeEventListener("resize", onResize);
        // Clear any pending save timeout
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
        }
      };
    }
  }, [blocks, categories]);

  /**
   * Helper function to get all connected blocks in a stack
   * @param block - The starting block
   * @returns Array of all connected blocks
   */
  const getAllConnectedBlocks = (
    block: Blockly.BlockSvg
  ): Blockly.BlockSvg[] => {
    const connectedBlocks: Blockly.BlockSvg[] = [];

    // Helper function to recursively collect all child blocks
    const collectBlocks = (currentBlock: Blockly.BlockSvg) => {
      // Add current block
      connectedBlocks.push(currentBlock);

      // Get all input connections
      const inputs = currentBlock.inputList;
      inputs.forEach((input) => {
        if (input.connection) {
          const connectedBlock = input.connection.targetBlock();
          if (
            connectedBlock &&
            !connectedBlocks.includes(connectedBlock as Blockly.BlockSvg)
          ) {
            collectBlocks(connectedBlock as Blockly.BlockSvg);
          }
        }
      });

      // Get next statement connection (blocks connected below)
      const nextConnection = currentBlock.nextConnection;
      if (nextConnection) {
        const nextBlock = nextConnection.targetBlock();
        if (nextBlock && !connectedBlocks.includes(nextBlock)) {
          collectBlocks(nextBlock);
        }
      }
    };

    // Start collection from the top-most block in the stack
    let topBlock = block;
    while (
      topBlock.previousConnection &&
      topBlock.previousConnection.targetBlock()
    ) {
      topBlock = topBlock.previousConnection.targetBlock()!;
    }

    // Collect all blocks starting from the top
    collectBlocks(topBlock);

    return connectedBlocks;
  };

  // Handle block highlighting
  useEffect(() => {
    if (!workspace.current) return;

    // Remove previous highlights
    if (previousHighlightedBlocks.current.length > 0) {
      previousHighlightedBlocks.current.forEach((block) => {
        block.removeSelect();
      });
      previousHighlightedBlocks.current = [];
    }

    // Add new highlights
    if (highlightBlockId) {
      const allBlocks = workspace.current.getAllBlocks(true);
      const blockToHighlight = allBlocks.find(
        (block) => block.id === highlightBlockId
      );

      if (blockToHighlight) {
        // Get all connected blocks in the stack
        const connectedBlocks = getAllConnectedBlocks(blockToHighlight);

        // Highlight all connected blocks
        connectedBlocks.forEach((block) => {
          block.addSelect();
        });

        // Store references for later cleanup
        previousHighlightedBlocks.current = connectedBlocks;

        // Optionally scroll the main block into view
        // workspace.current.centerOnBlock(blockToHighlight.id);
      }
    }
  }, [highlightBlockId]);

  // Handle Escape key press for Project Modal

  /**
   * Arranges blocks vertically from top to bottom without overlapping
   * @param blockIds - Array of block IDs to arrange
   * @param startX - Starting X position (default: 20)
   * @param startY - Starting Y position (default: 20)
   * @param gapY - Vertical gap between blocks (default: 20)
   */
  const arrangeBlocks = (
    blockIds: string[],
    startX: number = 20,
    startY: number = 20,
    gapY: number = 20
  ) => {
    if (!workspace.current) return;

    let currentY = startY; // Starting Y position

    blockIds.forEach((blockId) => {
      const block = workspace.current!.getBlockById(blockId);
      if (block) {
        // Get current position
        const currentPos = block.getRelativeToSurfaceXY();

        // Move block to new position - align X to startX and set Y to currentY
        block.moveBy(startX - currentPos.x, currentY - currentPos.y);

        // Get the rendered SVG element to calculate actual height
        const svgBlock = block.getSvgRoot();
        if (svgBlock) {
          const bbox = svgBlock.getBBox();
          // Update currentY for next block (current position + height + gap)
          currentY += bbox.height + gapY;
        }
      }
    });
  };

  const handleClearWorkspace = () => {
    if (!workspace.current) return;

    // Check if there are any blocks in the workspace
    const hasBlocks = workspace.current.getAllBlocks().length > 0;

    if (hasBlocks) {
      // Show confirmation dialog
      const shouldClear = window.confirm(
        "Are you sure you want to clear all blocks from the workspace? This action cannot be undone."
      );

      if (!shouldClear) {
        return;
      }
    }

    // Clear the workspace and blockbox
    workspace.current.clear();
    if (blockbox.current) {
      blockbox.current.empty();
    }

    // Update the workspace to clear the code and runner
    updateWorkspace();

    // Clear the python code to reset the runner
    pyCode?.(JSON.stringify([]));
  };

  const handleArrange = () => {
    if (!workspace.current) return;

    // Get all top-level blocks
    const topBlocks = workspace.current.getTopBlocks(false);
    if (topBlocks.length === 0) {
      return; // No blocks to arrange
    }

    // Get block IDs
    const blockIds = topBlocks.map((block) => block.id);

    // Arrange blocks vertically
    arrangeBlocks(blockIds);

    // Update the workspace to generate code
    updateWorkspace();
  };

  const handleBox = async () => {
    if (
      !workspace.current ||
      !blockbox.current ||
      !currentProject.current ||
      !session?.user?.id
    ) {
      return;
    }

    try {
      // Check if there are any blocks in the workspace
      const hasBlocks = workspace.current.getAllBlocks().length > 0;

      if (!hasBlocks) {
        toast.error("No blocks in the workspace to box.");
        return;
      }

      // Confirm action
      const shouldBox = window.confirm(
        "This will move all workspace blocks to the blockbox. The current state will be saved. Continue?"
      );

      if (!shouldBox) {
        return;
      }

      setSaveStatus("saving");

      // Step 1: Clear blockbox
      blockbox.current.empty();

      // Step 2: Capture the original workspace state (before moving blocks)
      const originalState = captureCurrentWorkspaceState(
        workspace.current,
        blockbox.current
      );

      // Step 3: Move all blocks from workspace to blockbox
      const movedCount = moveAllBlocksToBlockbox(
        workspace.current,
        blockbox.current
      );

      if (movedCount === 0) {
        toast.error("No blocks could be moved to the blockbox.");
        setSaveStatus("idle");
        return;
      }

      // Step 4: Workspace is now empty (blocks were removed in moveAllBlocksToBlockbox)

      // Step 5: Capture the new state (empty workspace with filled blockbox)
      const currentState = captureCurrentWorkspaceState(
        workspace.current,
        blockbox.current
      );

      // Save both states to database
      const response = await fetch(
        `/api/projects/${currentProject.current.id}/original`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonData: JSON.stringify(currentState),
            origJsonData: JSON.stringify(originalState),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || data.error) {
        console.error("Error saving project:", data.error);
        setSaveStatus("error");
        toast.error("Failed to save the boxed state. Please try again.");
        setTimeout(() => setSaveStatus("idle"), 3000);
      } else {
        setSaveStatus("saved");
        // Update the workspace to clear the code view
        updateWorkspace();
        setTimeout(() => setSaveStatus("idle"), 2000);
        toast.success(`Successfully boxed ${movedCount} block(s).`);
      }
    } catch (error) {
      console.error("Error boxing blocks:", error);
      setSaveStatus("error");
      toast.error("An error occurred while boxing blocks.");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  };

  const handleUnboxAll = async () => {
    if (
      !workspace.current ||
      !blockbox.current ||
      !currentProject.current ||
      !session?.user?.id
    ) {
      return;
    }

    try {
      // Step 1: Check if orig_json_data is not empty for the current project
      if (
        !currentProject.current.origJsonData ||
        (typeof currentProject.current.origJsonData === "object" &&
          Object.keys(currentProject.current.origJsonData).length === 0)
      ) {
        // Step 2: If orig_json_data is empty, display warning message
        toast.error(
          "No original workspace data available to unbox all. Please use the 'Box' button first."
        );
        return;
      }

      // Parse the original JSON data if it's a string
      const origData =
        typeof currentProject.current.origJsonData === "string"
          ? JSON.parse(currentProject.current.origJsonData)
          : currentProject.current.origJsonData;

      // Confirm action
      const shouldUnboxAll = window.confirm(
        "This will restore the original workspace state from before boxing. Current workspace will be replaced. Continue?"
      );

      if (!shouldUnboxAll) {
        return;
      }

      setSaveStatus("saving");

      try {
        // Disable events during workspace loading to prevent multiple updateWorkspace calls
        Blockly.Events.disable();

        // Step 1: Clear current workspace completely
        workspace.current.clear();

        // Load the workspace blocks
        Blockly.serialization.workspaces.load(origData, workspace.current);

        // Update flex block messages to reflect current blk_message data
        updateAllFlexBlockMessages(workspace.current);

        // Step 2: If loading successful, clear all blocks in blockbox
        blockbox.current.empty();

        // Restore blockbox contents if present in the original data
        if ("blockbox" in origData && Array.isArray(origData.blockbox)) {
          const blockboxStrings = origData.blockbox.map((item: any) =>
            typeof item === "string" ? item : JSON.stringify(item)
          );
          if (blockboxStrings.length > 0) {
            blockbox.current.setContents(blockboxStrings);
          }
        }
      } catch (error) {
        // Step 2: If loading fails, do not clear blockbox and display error
        console.error("Error loading original workspace data:", error);
        setSaveStatus("error");
        toast.error("Failed to restore original workspace. Please try again.");
        setTimeout(() => setSaveStatus("idle"), 3000);
      } finally {
        // Re-enable events and trigger single updateWorkspace call
        Blockly.Events.enable();
        updateWorkspace();

        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
        toast.success("Successfully unboxed all blocks to the original workspace.");
      }
    } catch (error) {
      console.error("Error during unbox all operation:", error);
      setSaveStatus("error");
      toast.error("An error occurred during unbox all operation.");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  };

  const handleUnboxOne = () => {
    if (!workspace.current || !blockbox.current) {
      return;
    }

    try {
      // Get the contents of the blockbox
      const blockboxContents = blockbox.current.getContents();

      if (!blockboxContents || blockboxContents.length === 0) {
        toast.info("No blocks available in the blockbox for unbox one.");
        return;
      }

      // Get the top block (first item) from blockbox
      const topBlockJson = blockboxContents[0];

      if (!topBlockJson) {
        toast.info("No blocks available in the blockbox for unbox one.");
        return;
      }

      // Parse the JSON string
      let blockData;
      try {
        blockData = JSON.parse(topBlockJson);
      } catch (error) {
        console.error("Error parsing block from blockbox:", error);
        toast.error("Failed to parse block from blockbox.");
        return;
      }

      // Find the bottom-most position of existing blocks
      const allBlocks = workspace.current.getAllBlocks(false);
      let bottomY = 50; // Default Y position if workspace is empty
      let leftX = 50; // Default X position

      if (allBlocks.length > 0) {
        // Find the bottom-most block position
        allBlocks.forEach((block) => {
          const pos = block.getRelativeToSurfaceXY();
          const svgBlock = block.getSvgRoot();
          if (svgBlock) {
            const bbox = svgBlock.getBBox();
            const blockBottom = pos.y + bbox.height;
            if (blockBottom > bottomY) {
              bottomY = blockBottom;
              leftX = pos.x; // Align with the X position of the bottom-most block
            }
          }
        });

        // Add a gap between the last block and the new one
        bottomY += 30; // 30px gap
      }

      // Create the block in the workspace
      const newBlock = Blockly.serialization.blocks.append(
        blockData,
        workspace.current
      );

      if (newBlock) {
        // Get the current position of the newly created block
        const currentPos = newBlock.getRelativeToSurfaceXY();

        // Move the block to the calculated position
        newBlock.moveBy(leftX - currentPos.x, bottomY - currentPos.y);

        // Remove the top block from blockbox
        const remainingBlocks = blockboxContents.slice(1);
        blockbox.current.setContents(remainingBlocks);

        // Update the workspace to generate code
        updateWorkspace();
      } else {
        toast.error("Failed to add block to workspace.");
      }
    } catch (error) {
      console.error("Error adding unbox one block:", error);
      toast.error("An error occurred while adding unbox one block.");
    }
  };



  return (
    <div className="h-full relative flex flex-col">
      {/* Loading overlay */}
      {(isLoading || projectLoading) && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
          <div className="text-gray-600 text-center">
            {projectLoading ? "Loading project..." : "Loading blocks..."}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center px-6 py-3 border-b border-gray-200 bg-white shadow-sm">
        {/* Left - Project Title */}
        <div className="flex items-center">
          {isEditingTitle ? (
            <input
              type="text"
              value={editedTitle}
              onChange={(e) => setEditedTitle(e.target.value)}
              onKeyDown={async (e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const trimmedTitle = editedTitle.trim();
                  if (trimmedTitle) {
                    await handleProjectTitleUpdate(trimmedTitle);
                  }
                  setIsEditingTitle(false);
                } else if (e.key === "Escape") {
                  setEditedTitle(projectTitle);
                  setIsEditingTitle(false);
                }
              }}
              onBlur={async () => {
                const trimmedTitle = editedTitle.trim();
                if (trimmedTitle) {
                  await handleProjectTitleUpdate(trimmedTitle);
                }
                setIsEditingTitle(false);
              }}
              className="px-3 py-1 text-lg font-medium text-gray-700 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white min-w-0 max-w-xs"
              autoFocus
            />
          ) : (
            <span
              className="px-3 py-1 text-lg font-medium text-gray-700 cursor-pointer hover:text-gray-900 hover:bg-gray-100 rounded transition-colors min-w-0 max-w-xs truncate"
              onDoubleClick={() => {
                setEditedTitle(projectTitle);
                setIsEditingTitle(true);
              }}
              title={`${projectTitle} (Double-click to edit)`}
            >
              {projectTitle}
            </span>
          )}
        </div>

        {/* Spacer */}
        <div className="flex-1"></div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleNewProject}
            className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-1"
          >
            <span>New Project</span>
          </button>

          <button 
            onClick={handleOpenProject}
            className="px-4 py-2 text-sm font-medium bg-white border text-black rounded-md hover:bg-gray-50 transition-colors flex items-center space-x-1"
          >
            <span>Open Project</span>
          </button>

          <button
            onClick={handleArrange}
            className="px-4 py-2 text-sm font-medium bg-white border text-black rounded-md hover:bg-gray-50 transition-colors flex items-center space-x-1"
          >
            <span>Arrange</span>
          </button>
          
          <button
            onClick={handleUnboxOne}
            className="px-4 py-2 text-sm font-medium bg-white border text-black rounded-md hover:bg-gray-50 transition-colors flex items-center space-x-1"
          >
            <span>Unbox One</span>
          </button>

          <button
            onClick={handleUnboxAll}
            className="px-4 py-2 text-sm font-medium bg-white border text-black rounded-md hover:bg-gray-50 transition-colors flex items-center space-x-1"
          >
            <span>Unbox All</span>
          </button>

          <button
            onClick={handleBox}
            className="px-4 py-2 text-sm font-medium bg-white border text-black rounded-md hover:bg-gray-50 transition-colors flex items-center space-x-1"
          >
            <span>Box</span>
          </button>

          <button
            onClick={handleClearWorkspace}
            className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors flex items-center space-x-1"
          >
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Blockly workspace */}
      <div className="flex-1 relative">
        <div ref={blocklyDiv} className="h-full w-full" />
      </div>


    </div>
  );
}
