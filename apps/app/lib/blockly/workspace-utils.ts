import * as Blockly from "blockly";
import { Blockbox } from "./blockbox/blockbox";

/**
 * Moves all blocks from workspace to blockbox
 * @param workspace - The Blockly workspace
 * @param blockbox - The blockbox instance
 * @returns The number of blocks moved
 */
export function moveAllBlocksToBlockbox(
  workspace: Blockly.WorkspaceSvg,
  blockbox: Blockbox
): number {
  try {
    // Get all top-level blocks from the workspace
    const topBlocks = workspace.getTopBlocks(false);
    
    if (topBlocks.length === 0) {
      return 0;
    }

    // Prepare an array to hold the serialized blocks
    const blockJsonStrings: string[] = [];

    // Serialize each top-level block (including its children)
    for (const block of topBlocks) {
      try {
        // Use Blockly's standard serialization to get the block state
        // This will include all connected blocks (children, next blocks, etc.)
        const blockJson = Blockly.serialization.blocks.save(block as any);

        // Skip if serialization failed
        if (!blockJson) {
          continue;
        }

        // Ensure the block has a 'kind' property which blockbox expects
        // Set it to 'block' which is the standard kind for regular blocks
        const blockJsonWithKind = blockJson as any;
        if (!blockJsonWithKind.kind) {
          blockJsonWithKind.kind = 'block';
        }

        // Convert to JSON string
        const jsonString = JSON.stringify(blockJsonWithKind);

        // Add to our array
        blockJsonStrings.push(jsonString);
      } catch (error) {
        console.error("Error serializing block:", error);
      }
    }

    if (blockJsonStrings.length === 0) {
      return 0;
    }

    // Set the new contents directly to the blockbox
    // Note: We assume the blockbox has been cleared before calling this function
    blockbox.setContents(blockJsonStrings);

    // Clear the workspace after successfully moving blocks to blockbox
    workspace.clear();

    return blockJsonStrings.length;
  } catch (error) {
    console.error("Error in moveAllBlocksToBlockbox:", error);
    return 0;
  }
}

/**
 * Saves workspace state to both original and current data fields
 * @param workspace - The Blockly workspace
 * @param blockbox - The blockbox instance
 * @returns Object containing both workspace states
 */
export function captureWorkspaceStates(
  workspace: Blockly.WorkspaceSvg,
  blockbox: Blockbox | null
): {
  originalState: any;
  currentState: any;
} {
  // Capture original state (before moving to blockbox)
  const originalState = Blockly.serialization.workspaces.save(workspace);
  
  // Add blockbox contents to the state if available
  if (blockbox && !('blockbox' in originalState)) {
    const blockboxContents = blockbox.getContents();
    (originalState as any).blockbox = blockboxContents;
  }

  // For current state, we'll capture it after blocks are moved
  // This will be called again after the move operation
  const currentState = { ...originalState };

  return {
    originalState,
    currentState
  };
}

/**
 * Captures the current workspace state including blockbox
 * @param workspace - The Blockly workspace
 * @param blockbox - The blockbox instance
 * @returns The workspace state
 */
export function captureCurrentWorkspaceState(
  workspace: Blockly.WorkspaceSvg,
  blockbox: Blockbox | null
): any {
  const workspaceJson = Blockly.serialization.workspaces.save(workspace);
  
  // Add blockbox contents to the state
  if (blockbox && !('blockbox' in workspaceJson)) {
    const blockboxContents = blockbox.getContents();
    (workspaceJson as any).blockbox = blockboxContents;
  }

  return workspaceJson;
}