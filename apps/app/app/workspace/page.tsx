"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef, useCallback } from "react";
import BlockPanel from "@/components/workspace/BlockPanel";
import Chat from "@/components/workspace/Chat";
import Runner from "@/components/workspace/Runner";
import TabContainer from "@/components/workspace/TabContainer";
import TutorialEditor from "@/components/workspace/TutorialEditor";

export default function WorkspacePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isCodePanelCollapsed, setIsCodePanelCollapsed] = useState(false);
  const [isChatPanelCollapsed, setIsChatPanelCollapsed] = useState(false);
  const [pyCode, setPyCode] = useState<string>("");
  const [pyBlkCode, setPyBlkCode] = useState<string>("");
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [executingBlockId, setExecutingBlockId] = useState<string | null>(null);
  const [executingCellIndex, setExecutingCellIndex] = useState<number | null>(
    null
  );
  const [blocksFromChat, setBlocksFromChat] = useState<any>(null);
  const [projectFromEditor, setProjectFromEditor] = useState<any>(null);
  const [isApplyingEditorChanges, setIsApplyingEditorChanges] = useState(false);
  const [activeRightTab, setActiveRightTab] = useState<'runner' | 'editor'>('runner');
  const [showCode, setShowCode] = useState(false);

  // Panel height management
  const [tabsHeight, setTabsHeight] = useState<number>(65); // percentage of right panel height for TabContainer
  const [isDragging, setIsDragging] = useState(false);
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef<number>(0);
  const initialTabsHeight = useRef<number>(0);

  // Simple runner state (will be passed down from Runner via ref)
  const [runnerState, setRunnerState] = useState({
    isRunning: false,
    isReconnecting: false,
    isConnected: false,
    notebookCells: [] as any[],
    currentCellIndex: 0,
    connectionState: "disconnected",
    handleRunStep: () => {},
    handleRunAll: () => {},
    handleClear: () => {},
    handleStop: () => {},
    reconnect: () => {},
  });

  // Simple handler to update runner state from Runner component
  const handleRunnerStateChange = useCallback((newState: {
    isRunning: boolean;
    isReconnecting: boolean;
    isConnected: boolean;
    notebookCells: any[];
    currentCellIndex: number;
    connectionState: string;
    handleRunStep: () => void;
    handleRunAll: () => void;
    handleClear: () => void;
    handleStop: () => void;
    reconnect: () => void;
  }) => {
    setRunnerState(newState);
  }, []);

  // Editor state for toolbar
  const [editorState, setEditorState] = useState({
    handleApply: () => {},
    isApplying: false,
    hasUnsavedChanges: false,
    hasCode: false,
  });

  const handlePyCodeUpdate = (pyCodeStr: string) => {
    try {
      setPyCode(pyCodeStr);
    } catch (e) {
      // Fallback for plain code string
      setPyCode("");
    }
  };

  const handlePyBlkCodeUpdate = (pyBlkCodeStr: string) => {
    // Only update state if not applying editor changes
    if (!isApplyingEditorChanges) {
      setPyBlkCode(pyBlkCodeStr);
    }
    // If suspended, we ignore the PyBlockCode update entirely
  };

  const handleBlocksFromChat = (blocksData: any) => {
    // This will be called when the Chat receives blocks from the AI
    setBlocksFromChat(blocksData);

    // Clear the blocks after a short delay to reset for next conversion
    setTimeout(() => {
      setBlocksFromChat(null);
    }, 1000);
  };

  const handleProjectFromEditor = (projectData: any) => {
    // This will be called when the TutorialEditor converts PyBlockCode to project
    setIsApplyingEditorChanges(true); // Start suspension
    setProjectFromEditor(projectData);

    // Clear the project and reset flag after loading completes
    setTimeout(() => {
      setProjectFromEditor(null);
      setIsApplyingEditorChanges(false); // End suspension
    }, 1000);
  };

  const handleTutorialEditorError = (error: string) => {
    console.error("Tutorial Editor Error:", error);
    // You could add additional error handling here, like showing a notification
  };

  // Panel resize handlers
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartY.current = e.clientY;
    initialTabsHeight.current = tabsHeight;

    // Add global mouse event listeners
    const handleMouseMove = (e: MouseEvent) => {
      if (!rightPanelRef.current) return;

      const rightPanelRect = rightPanelRef.current.getBoundingClientRect();
      const rightPanelHeight = rightPanelRect.height;

      // Calculate new height based on mouse position
      const deltaY = e.clientY - dragStartY.current;
      const deltaPercentage = (deltaY / rightPanelHeight) * 100;

      let newTabsHeight = initialTabsHeight.current + deltaPercentage;

      // Constraints: chat panel should have minimum 25% height (1/4)
      // So tabs panel maximum height is 75%
      const minChatHeight = 25;
      const maxTabsHeight = 100 - minChatHeight;

      // Tabs panel minimum height is 25% (so chat panel max is 75%)
      const minTabsHeight = 25;

      newTabsHeight = Math.max(minTabsHeight, Math.min(maxTabsHeight, newTabsHeight));

      setTabsHeight(newTabsHeight);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [tabsHeight]);

  // Calculate chat height based on tabs height
  const chatHeight = 100 - tabsHeight;

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.push("/login");
    }
  }, [session, status, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div
      className={`flex h-[calc(100vh-60px)] bg-gray-50 ${
        isDragging ? 'select-none' : ''
      }`}
      style={{
        cursor: isDragging ? 'row-resize' : 'default'
      }}
    >
      {/* Block Panel - Left Side (65% width) */}
      <div className="w-[65%] bg-white border-r border-gray-200 relative">
        <BlockPanel
          pyCode={handlePyCodeUpdate}
          onProjectChange={setCurrentProjectId}
          highlightBlockId={executingBlockId}
          blocksToLoad={blocksFromChat}
          projectToLoad={projectFromEditor}
          onPyBlkCodeChange={handlePyBlkCodeUpdate}
        />
      </div>

      {/* Right Side Panels (35% width) */}
      <div ref={rightPanelRef} className="w-[35%] flex flex-col">
        {/* TabContainer with Runner and Editor - Dynamic height */}
        <div
          className="bg-white"
          style={{ height: `${tabsHeight}%` }}
        >
          <TabContainer
            activeTab={activeRightTab}
            onTabChange={setActiveRightTab}
            runnerProps={runnerState}
            editorProps={editorState}
            showCode={showCode}
            onShowCodeChange={setShowCode}
            runnerComponent={
              <Runner
                pyCode={pyCode}
                projectId={currentProjectId}
                isCollapsed={isCodePanelCollapsed}
                onToggleCollapse={() =>
                  setIsCodePanelCollapsed(!isCodePanelCollapsed)
                }
                onExecutingBlockChange={setExecutingBlockId}
                onExecutingCellChange={setExecutingCellIndex}
                executingCellIndex={executingCellIndex}
                showCode={showCode}
                onRunnerStateChange={handleRunnerStateChange}
              />
            }
            editorComponent={
              <TutorialEditor
                pyBlkCode={pyBlkCode}
                isActive={activeRightTab === 'editor'}
                suspendUpdates={isApplyingEditorChanges}
                onPyBlkCodeChange={handlePyBlkCodeUpdate}
                onProjectReceived={handleProjectFromEditor}
                onError={handleTutorialEditorError}
                onEditorStateChange={setEditorState}
              />
            }
          />
        </div>

        {/* Horizontal Resize Bar */}
        <div
          className={`h-2 bg-gray-200 hover:bg-gray-300 cursor-row-resize flex-shrink-0 transition-all duration-150 border-t border-b border-gray-300 ${
            isDragging ? 'bg-blue-400 border-blue-500' : ''
          }`}
          onMouseDown={handleResizeStart}
          title="Drag to resize panels"
        >
          <div className="w-full h-full flex items-center justify-center">
            <div className={`w-12 h-0.5 rounded transition-colors ${
              isDragging ? 'bg-white' : 'bg-gray-500'
            }`}></div>
          </div>
        </div>

        {/* Chat Panel - Shared below both tabs - Dynamic height */}
        <div
          className="bg-white"
          style={{ height: `${chatHeight}%` }}
        >
          <Chat onBlocksReceived={handleBlocksFromChat} />
        </div>
      </div>

      {/* Mobile Collapsed Panel Tabs */}
      {isCodePanelCollapsed && (
        <div
          className="md:hidden fixed right-0 top-[60px] h-1/2 w-12 bg-gray-800 text-white flex items-center justify-center cursor-pointer"
          onClick={() => setIsCodePanelCollapsed(false)}
        >
          <span className="transform -rotate-90 text-xs font-medium">Code</span>
        </div>
      )}
      {isChatPanelCollapsed && (
        <div
          className="md:hidden fixed right-0 bottom-0 h-1/2 w-12 bg-blue-600 text-white flex items-center justify-center cursor-pointer"
          onClick={() => setIsChatPanelCollapsed(false)}
        >
          <span className="transform -rotate-90 text-xs font-medium">Runner/Editor</span>
        </div>
      )}
    </div>
  );
}
