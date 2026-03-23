"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSession } from "next-auth/react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  oneDark,
  oneLight,
} from "react-syntax-highlighter/dist/esm/styles/prism";
import Ansi from "ansi-to-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";
// Jupyter API helpers removed - now using direct API calls
import { useJupyterWebSocketEnhanced } from "@/lib/hooks/useJupyterWebSocketEnhanced";
import { createJupyterNotebook } from "@/lib/jupyter/utils";
import type { JupyterMessage } from "@/lib/jupyter";

// Custom markdown components for consistent styling
const markdownComponents: Components = {
  img: (props) => (
    <img
      {...props}
      className="max-w-full h-auto rounded-lg shadow-sm border border-gray-200 my-2"
    />
  ),
  a: (props) => (
    <a
      {...props}
      target="_blank"
      rel="noopener noreferrer"
      className="text-blue-600 hover:text-blue-800 underline transition-colors"
    />
  ),
  p: (props) => (
    <p {...props} className="mb-2 text-gray-800 leading-relaxed" />
  ),
  h1: (props) => (
    <h1 {...props} className="text-xl font-bold mb-3 text-gray-900" />
  ),
  h2: (props) => (
    <h2 {...props} className="text-lg font-semibold mb-2 text-gray-900" />
  ),
  h3: (props) => (
    <h3 {...props} className="text-base font-medium mb-2 text-gray-900" />
  ),
  ul: (props) => (
    <ul {...props} className="list-disc list-inside mb-2 text-gray-800" />
  ),
  ol: (props) => (
    <ol {...props} className="list-decimal list-inside mb-2 text-gray-800" />
  ),
  li: (props) => (
    <li {...props} className="mb-1" />
  ),
  code: (props) => (
    <code {...props} className="bg-gray-100 px-1 py-0.5 rounded text-sm font-mono text-gray-800" />
  ),
  pre: (props) => (
    <pre {...props} className="bg-gray-100 p-3 rounded-lg overflow-x-auto text-sm font-mono text-gray-800 mb-2" />
  ),
};

// Function to detect YouTube URLs and render appropriate iframe
const renderVideo = (content: string) => {
  // Extract URL from markdown format if present
  const markdownLinkRegex = /\[([^\]]*)\]\(([^)]+)\)/;
  const markdownMatch = content.match(markdownLinkRegex);
  const url = markdownMatch ? markdownMatch[2] : content.trim();

  // YouTube URL patterns
  const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(youtubeRegex);

  if (match) {
    const videoId = match[1];
    return (
      <div className="my-3">
        <iframe
          src={`https://www.youtube.com/embed/${videoId}`}
          width="560"
          height="315"
          frameBorder="0"
          allowFullScreen
          className="max-w-full rounded-lg shadow-sm"
          title={markdownMatch ? markdownMatch[1] : 'YouTube video'}
        />
      </div>
    );
  }

  // Fallback for other video URLs
  return (
    <div className="my-3">
      <video
        src={url}
        controls
        className="w-full max-w-lg rounded-lg shadow-sm"
        title={markdownMatch ? markdownMatch[1] : 'Video'}
      >
        Your browser does not support the video tag.
      </video>
    </div>
  );
};

// Function to render block contents in order
const renderBlockContents = (contents: any) => {
  if (!contents || typeof contents !== 'object') {
    return null;
  }

  const contentElements: React.ReactNode[] = [];

  // Process content types in the order they appear in the JSON object
  Object.keys(contents).forEach((contentType, typeIndex) => {
    const items = contents[contentType];
    if (!Array.isArray(items) || items.length === 0) return;

    // Process each item in the array
    items.forEach((item: string, itemIndex: number) => {
      if (!item || typeof item !== 'string') return;

      const key = `${contentType}-${typeIndex}-${itemIndex}`;

      switch (contentType) {
        case 'text':
          contentElements.push(
            <div key={key} className="mb-3">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
              >
                {item}
              </ReactMarkdown>
            </div>
          );
          break;

        case 'image':
          contentElements.push(
            <div key={key} className="mb-3">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
              >
                {item}
              </ReactMarkdown>
            </div>
          );
          break;

        case 'link':
          contentElements.push(
            <div key={key} className="mb-3">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
              >
                {item}
              </ReactMarkdown>
            </div>
          );
          break;

        case 'video':
          contentElements.push(
            <div key={key}>
              {renderVideo(item)}
            </div>
          );
          break;

        default:
          // Handle any other content types as text
          contentElements.push(
            <div key={key} className="mb-3">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
              >
                {item}
              </ReactMarkdown>
            </div>
          );
          break;
      }
    });
  });

  return contentElements.length > 0 ? (
    <div className="mt-4 p-4 bg-blue-50 rounded-r-lg">
      <div>{contentElements}</div>
    </div>
  ) : '';
};

interface RunnerProps {
  pyCode: string;
  projectId: string | null;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onExecutingBlockChange?: (blockId: string | null) => void;
  onExecutingCellChange?: (cellIndex: number | null) => void;
  executingCellIndex?: number | null;
  showCode?: boolean; // New prop to control code visibility
  onRunnerStateChange?: (state: {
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
  }) => void;
}

interface OutputItem {
  type: "stream" | "execute_result" | "display_data" | "error" | "status";
  content: {
    text?: string;
    data?: Record<string, unknown>;
    ename?: string;
    evalue?: string;
    traceback?: string[];
    execution_state?: string;
  };
  cellIndex: number;
}

export default function Runner({
  pyCode,
  projectId,
  isCollapsed,
  onToggleCollapse,
  onExecutingBlockChange,
  onExecutingCellChange,
  executingCellIndex,
  showCode = true, // Default to showing code
  onRunnerStateChange,
}: RunnerProps) {
  const { data: session } = useSession();
  const [outputs, setOutputs] = useState<OutputItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentCellIndex, setCurrentCellIndex] = useState<number>(0);
  const [executingCellIdx, setExecutingCellIdx] = useState<number | null>(null);
  const [lastExecutedCellIndex, setLastExecutedCellIndex] = useState<
    number | null
  >(null);
  const [hasStartedExecution, setHasStartedExecution] = useState(false);
  const [kernelId, setKernelId] = useState<string | null>(null);
  const [wsInfo, setWsInfo] = useState<{
    wsUrl: string;
    token?: string;
    sessionId?: string;
  } | null>(null);
  const [notebookCells, setNotebookCells] = useState<
    Array<{
      cell_type: "code" | "markdown";
      source: string[] | string;
      metadata: {
        id?: string;
        contents?: any;
        [key: string]: any;
      };
      execution_count?: number | null;
      outputs?: unknown[];
    }>
  >([]);
  const executionQueue = useRef<Array<{ code: string; index: number }>>([]);
  const abortController = useRef<AbortController | null>(null);
  const lastPyCode = useRef<string>("");
  const codeContainerRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  // Initialize Jupyter kernel and WebSocket
  useEffect(() => {
    if (!session?.user?.id) return;

    const initializeKernel = async () => {
      try {
        // Get or create kernel
        const kernelResponse = await fetch("/api/jupyter/kernel");
        if (!kernelResponse.ok) {
          console.error("Failed to get kernel");
          return;
        }
        const { kernelId: kId } = await kernelResponse.json();
        if (!kId) {
          console.error("Failed to get kernel");
          return;
        }
        setKernelId(kId);

        // Get WebSocket info
        const wsResponse = await fetch(
          `/api/jupyter/websocket?kernelId=${kId}`
        );
        if (!wsResponse.ok) {
          console.error("Failed to get WebSocket info");
          return;
        }
        const { wsUrl, token, sessionId } = await wsResponse.json();
        if (!wsUrl) {
          console.error("Failed to get WebSocket info");
          return;
        }
        setWsInfo({ wsUrl, token, sessionId });
      } catch (error) {
        console.error("Error initializing kernel:", error);
      }
    };

    initializeKernel();
  }, [session]);

  // Save and load notebook when pyCode changes
  useEffect(() => {
    if (!projectId || !session?.user?.id) return;

    const handleCodeUpdate = async () => {
      // If pyCode has changed and is not empty, create and save notebook
      if (pyCode && pyCode !== lastPyCode.current) {
        lastPyCode.current = pyCode;

        try {
          // Parse the enhanced code JSON
          let blockPyCode;
          try {
            blockPyCode = JSON.parse(pyCode);
          } catch (e) {
            // Fallback for old format (plain string)
            blockPyCode = [];
          }

          // Create notebook with block metadata
          const notebook = createJupyterNotebook(blockPyCode);

          // Save notebook to Jupyter server
          const filename = `${projectId}.ipynb`;
          const subPath = "projects";
          const notebookContent = JSON.stringify(notebook, null, 2);
          await fetch("/api/jupyter/files", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              filename,
              content: notebookContent,
              subPath,
            }),
          });

          console.log(`Notebook saved: ${subPath}/${filename}`);

          // Update notebook cells for execution
          const cells = notebook.cells || [];
          setNotebookCells(cells);
          setCurrentCellIndex(0);
          currentCellIndexRef.current = 0;
          // Clear outputs when code changes
          setOutputs([]);
          setExecutingCellIdx(null);
          executingCellIdxRef.current = null;
          setHasStartedExecution(false);
          // Clear cell refs when cells change
          cellRefs.current = {};
        } catch (error) {
          console.error("Error creating/saving notebook:", error);
        }
      }
    };

    handleCodeUpdate();
  }, [pyCode, projectId, session]);

  // Auto-scroll to current executing cell and set initial block highlighting
  useEffect(() => {
    if (currentCellIndex !== null && cellRefs.current[currentCellIndex]) {
      const cellElement = cellRefs.current[currentCellIndex];
      cellElement?.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "nearest",
      });
    }

    // When not running and execution has started, highlight the next block to be executed
    if (
      !isRunning &&
      hasStartedExecution &&
      currentCellIndex < notebookCells.length
    ) {
      const currentCell = notebookCells[currentCellIndex];
      // Skip highlighting for import cells (blockId === "imports")
      if (currentCell?.metadata?.id && currentCell.metadata.id !== "imports") {
        onExecutingBlockChange?.(String(currentCell.metadata.id));
      } else {
        // If current cell is imports, look for the next non-import cell to highlight
        let nextCellIndex = currentCellIndex + 1;
        while (nextCellIndex < notebookCells.length) {
          const nextCell = notebookCells[nextCellIndex];
          if (nextCell?.metadata?.id && nextCell.metadata.id !== "imports") {
            onExecutingBlockChange?.(String(nextCell.metadata.id));
            break;
          }
          nextCellIndex++;
        }
        // If no non-import cells found, clear highlighting
        if (nextCellIndex >= notebookCells.length) {
          onExecutingBlockChange?.(null);
        }
      }
    }
  }, [
    currentCellIndex,
    isRunning,
    notebookCells,
    onExecutingBlockChange,
    hasStartedExecution,
  ]);

  // WebSocket connection with auto-reconnection
  const {
    isConnected,
    isConnecting,
    isReconnecting,
    connectionState,
    executeCode: executeCell,
    reconnect,
    setAutoReconnection,
    isAutoReconnectionEnabled,
    client,
  } = useJupyterWebSocketEnhanced({
    kernelId: kernelId || "",
    wsUrl: wsInfo?.wsUrl || "",
    token: wsInfo?.token,
    sessionId: wsInfo?.sessionId,
    username: session?.user?.id || "userId",
    autoConnect: !!(kernelId && wsInfo?.wsUrl),
    onMessage: (message: JupyterMessage) => {
      handleJupyterMessage(message);
    },
    reconnectionConfig: {
      enabled: true, // Auto-reconnection enabled by default
      maxRetries: 5,
      initialDelay: 1000,
      maxDelay: 30000,
      backoffMultiplier: 1.5,
      enableHeartbeat: true,
      heartbeatInterval: 30000,
    },
  });

  // Use refs to avoid stale closure issues
  const executingCellIdxRef = useRef(executingCellIdx);
  const currentCellIndexRef = useRef(currentCellIndex);

  useEffect(() => {
    executingCellIdxRef.current = executingCellIdx;
  }, [executingCellIdx]);

  useEffect(() => {
    currentCellIndexRef.current = currentCellIndex;
  }, [currentCellIndex]);

  // Handle incoming Jupyter messages
  const handleJupyterMessage = useCallback(
    (message: JupyterMessage) => {
      const msgType = message.header.msg_type;
      const cellIdx =
        executingCellIdxRef.current !== null
          ? executingCellIdxRef.current
          : currentCellIndexRef.current;

      switch (msgType) {
        case "stream":
          setOutputs((prev) => [
            ...prev,
            {
              type: "stream",
              content: message.content,
              cellIndex: cellIdx,
            },
          ]);
          break;

        case "execute_result":
          setOutputs((prev) => [
            ...prev,
            {
              type: "execute_result",
              content: message.content,
              cellIndex: cellIdx,
            },
          ]);
          break;

        case "display_data":
          setOutputs((prev) => [
            ...prev,
            {
              type: "display_data",
              content: message.content,
              cellIndex: cellIdx,
            },
          ]);
          break;

        case "error":
          setOutputs((prev) => [
            ...prev,
            {
              type: "error",
              content: message.content,
              cellIndex: cellIdx,
            },
          ]);
          break;

        case "status":
          if (message.content.execution_state === "idle") {
            // Mark current cell as last executed
            setLastExecutedCellIndex(cellIdx);

            if (executionQueue.current && executionQueue.current.length > 0) {
              // Execute next cell in queue
              const nextCell = executionQueue.current.shift();
              if (nextCell) {
                setExecutingCellIdx(nextCell.index);
                setCurrentCellIndex(nextCell.index);
                executingCellIdxRef.current = nextCell.index;
                currentCellIndexRef.current = nextCell.index;
                onExecutingCellChange?.(nextCell.index);

                // Clear current block highlighting when moving to next
                onExecutingBlockChange?.(null);

                // Look ahead to highlight the NEXT non-import block after this one
                let upcomingIndex = -1;
                if (executionQueue.current.length > 0) {
                  upcomingIndex = executionQueue.current[0].index;
                } else {
                  // If no more in queue, find the next non-import cell after nextCell.index
                  let searchIndex = nextCell.index + 1;
                  while (searchIndex < notebookCells.length) {
                    const searchCell = notebookCells[searchIndex];
                    if (
                      searchCell?.metadata?.id &&
                      searchCell.metadata.id !== "imports"
                    ) {
                      upcomingIndex = searchIndex;
                      break;
                    }
                    searchIndex++;
                  }
                }

                if (
                  upcomingIndex >= 0 &&
                  upcomingIndex < notebookCells.length &&
                  notebookCells[upcomingIndex]?.metadata?.id &&
                  notebookCells[upcomingIndex].metadata.id !== "imports"
                ) {
                  onExecutingBlockChange?.(
                    String(notebookCells[upcomingIndex].metadata.id)
                  );
                }

                // Scroll to next cell
                setTimeout(() => {
                  cellRefs.current[nextCell.index]?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                    inline: "nearest",
                  });
                }, 100);

                executeCell(nextCell.code);
              } else {
                setIsRunning(false);
                setExecutingCellIdx(null);
                executingCellIdxRef.current = null;
                onExecutingCellChange?.(null);
                onExecutingBlockChange?.(null);
              }
            } else {
              setIsRunning(false);
              setExecutingCellIdx(null);
              executingCellIdxRef.current = null;
              onExecutingCellChange?.(null);
              onExecutingBlockChange?.(null);
            }
          }
          break;
      }
    },
    [
      currentCellIndex,
      executingCellIdx,
      executeCell,
      notebookCells,
      onExecutingCellChange,
      onExecutingBlockChange,
      hasStartedExecution,
    ]
  );

  const handleRunStep = useCallback(async () => {
    // Check if we need to wait for reconnection
    if (isReconnecting) {
      console.log("Waiting for reconnection...");
      return;
    }

    // If disconnected, attempt to reconnect
    if (!isConnected && !isConnecting) {
      console.log("Not connected, attempting to reconnect...");
      try {
        await reconnect();
      } catch (error) {
        console.error("Failed to reconnect:", error);
        return;
      }
    }

    if (notebookCells.length === 0 || currentCellIndex >= notebookCells.length)
      return;

    setIsRunning(true);
    setHasStartedExecution(true);
    setExecutingCellIdx(currentCellIndex);
    executingCellIdxRef.current = currentCellIndex;
    onExecutingCellChange?.(currentCellIndex);

    const cell = notebookCells[currentCellIndex];

    // Look ahead to highlight the NEXT non-import block to be executed
    let nextCellIndex = currentCellIndex + 1;
    while (nextCellIndex < notebookCells.length) {
      const nextCell = notebookCells[nextCellIndex];
      if (nextCell?.metadata?.id && nextCell.metadata.id !== "imports") {
        onExecutingBlockChange?.(String(nextCell.metadata.id));
        break;
      }
      nextCellIndex++;
    }
    // If no non-import cells found, clear highlighting
    if (nextCellIndex >= notebookCells.length) {
      onExecutingBlockChange?.(null);
    }

    // Scroll to current cell
    setTimeout(() => {
      cellRefs.current[currentCellIndex]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "nearest",
      });
    }, 100);

    if (cell.cell_type === "code") {
      const code = Array.isArray(cell.source)
        ? cell.source.join("")
        : cell.source;

      // Skip content-only blocks (no executable code) - they display but don't execute
      if (!code.trim()) {
        setCurrentCellIndex((prev) =>
          Math.min(prev + 1, notebookCells.length - 1)
        );
        setIsRunning(false);
        setExecutingCellIdx(null);
        executingCellIdxRef.current = null;
        return;
      }

      try {
        await executeCell(code);
        setCurrentCellIndex((prev) =>
          Math.min(prev + 1, notebookCells.length - 1)
        );
      } catch (error) {
        console.error("Error executing cell:", error);
        setIsRunning(false);
        setExecutingCellIdx(null);
        executingCellIdxRef.current = null;
        onExecutingCellChange?.(null);
        onExecutingBlockChange?.(null);
      }
    } else {
      // Skip non-code cells
      setCurrentCellIndex((prev) =>
        Math.min(prev + 1, notebookCells.length - 1)
      );
      setIsRunning(false);
      setExecutingCellIdx(null);
      executingCellIdxRef.current = null;
    }
  }, [
    isReconnecting,
    isConnected,
    isConnecting,
    notebookCells,
    currentCellIndex,
    reconnect,
    executeCell,
    onExecutingCellChange,
    onExecutingBlockChange,
  ]);

  const handleRunAll = useCallback(async () => {
    // Check if we need to wait for reconnection
    if (isReconnecting) {
      console.log("Waiting for reconnection...");
      return;
    }

    // If disconnected, attempt to reconnect
    if (!isConnected && !isConnecting) {
      console.log("Not connected, attempting to reconnect...");
      try {
        await reconnect();
      } catch (error) {
        console.error("Failed to reconnect:", error);
        return;
      }
    }

    if (notebookCells.length === 0) return;

    setIsRunning(true);
    setHasStartedExecution(true);
    executionQueue.current = [];

    // Queue all code cells with their indices (skip content-only blocks)
    let firstCodeCellIndex = -1;
    for (let i = 0; i < notebookCells.length; i++) {
      const cell = notebookCells[i];
      if (cell.cell_type === "code") {
        const code = Array.isArray(cell.source)
          ? cell.source.join("")
          : cell.source;
        // Only queue cells that have actual executable code (skip content-only blocks)
        if (code.trim()) {
          executionQueue.current.push({ code, index: i });
          if (firstCodeCellIndex === -1) {
            firstCodeCellIndex = i;
          }
        }
      }
    }

    // Start execution with the first cell
    if (executionQueue.current.length > 0 && firstCodeCellIndex >= 0) {
      const firstCell = executionQueue.current.shift()!;
      setCurrentCellIndex(firstCell.index);
      setExecutingCellIdx(firstCell.index);
      executingCellIdxRef.current = firstCell.index;
      currentCellIndexRef.current = firstCell.index;
      onExecutingCellChange?.(firstCell.index);

      // Look ahead to highlight the NEXT non-import block after the first one
      let nextBlockIndex = -1;
      if (executionQueue.current.length > 0) {
        nextBlockIndex = executionQueue.current[0].index;
      } else {
        // If no more in queue, find the next non-import cell after firstCell.index
        let searchIndex = firstCell.index + 1;
        while (searchIndex < notebookCells.length) {
          const searchCell = notebookCells[searchIndex];
          if (
            searchCell?.metadata?.id &&
            searchCell.metadata.id !== "imports"
          ) {
            nextBlockIndex = searchIndex;
            break;
          }
          searchIndex++;
        }
      }

      if (
        nextBlockIndex >= 0 &&
        nextBlockIndex < notebookCells.length &&
        notebookCells[nextBlockIndex]?.metadata?.id &&
        notebookCells[nextBlockIndex].metadata.id !== "imports"
      ) {
        onExecutingBlockChange?.(
          String(notebookCells[nextBlockIndex].metadata.id)
        );
      } else if (
        notebookCells[firstCell.index]?.metadata?.id &&
        notebookCells[firstCell.index].metadata.id !== "imports"
      ) {
        // If no next block but current block is not imports, highlight current
        onExecutingBlockChange?.(
          String(notebookCells[firstCell.index].metadata.id)
        );
      }

      // Scroll to first cell
      setTimeout(() => {
        cellRefs.current[firstCell.index]?.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "nearest",
        });
      }, 100);

      try {
        await executeCell(firstCell.code);
      } catch (error) {
        console.error("Error starting execution:", error);
        setIsRunning(false);
        setExecutingCellIdx(null);
        executingCellIdxRef.current = null;
        executionQueue.current = [];
        onExecutingCellChange?.(null);
        onExecutingBlockChange?.(null);
      }
    } else {
      setIsRunning(false);
    }
  }, [
    isReconnecting,
    isConnected,
    isConnecting,
    notebookCells,
    reconnect,
    executeCell,
    onExecutingCellChange,
    onExecutingBlockChange,
  ]);

  const handleClear = useCallback(() => {
    setOutputs([]);
    setCurrentCellIndex(0);
    setExecutingCellIdx(null);
    executingCellIdxRef.current = null;
    currentCellIndexRef.current = 0;
    setLastExecutedCellIndex(null);
    setHasStartedExecution(false);
    onExecutingCellChange?.(null);

    // Don't highlight any blocks after clearing - only highlight after execution starts
    onExecutingBlockChange?.(null);
  }, [onExecutingCellChange, onExecutingBlockChange]);

  const handleStop = useCallback(() => {
    executionQueue.current = [];
    setIsRunning(false);
    setExecutingCellIdx(null);
    executingCellIdxRef.current = null;
    onExecutingCellChange?.(null);
    onExecutingBlockChange?.(null);

    // Send interrupt signal to kernel if possible
    if (client && kernelId) {
      // Note: Interrupt functionality would need to be implemented in the WebSocket client
      console.log("Stopping execution...");
    }

    const stoppedCellIdx =
      executingCellIdxRef.current !== null
        ? executingCellIdxRef.current
        : currentCellIndexRef.current;
    setOutputs((prev) => [
      ...prev,
      {
        type: "status",
        content: { text: "\n[Execution stopped by user]\n" },
        cellIndex: stoppedCellIdx,
      },
    ]);
  }, [client, kernelId, onExecutingCellChange, onExecutingBlockChange]);

  // Update parent state for toolbar
  useEffect(() => {
    if (onRunnerStateChange) {
      onRunnerStateChange({
        isRunning,
        isReconnecting,
        isConnected,
        notebookCells,
        currentCellIndex,
        connectionState,
        handleRunStep,
        handleRunAll,
        handleClear,
        handleStop,
        reconnect,
      });
    }
  }, [
    isRunning,
    isReconnecting,
    isConnected,
    notebookCells,
    currentCellIndex,
    connectionState,
    handleRunStep,
    handleRunAll,
    handleClear,
    handleStop,
    reconnect,
    onRunnerStateChange,
  ]);

  // Helper function to get outputs for a specific cell
  const getCellOutputs = (cellIndex: number) => {
    return outputs.filter((output) => output.cellIndex === cellIndex);
  };

  // Render output content with ANSI color support
  const renderOutput = (output: OutputItem, _idx: number) => {
    switch (output.type) {
      case "stream":
        return (
          <pre className="whitespace-pre-wrap text-gray-800 font-mono text-sm">
            <Ansi>{output.content.text || ""}</Ansi>
          </pre>
        );
      case "execute_result":
        const resultText = String(
          output.content.data?.["text/plain"] ||
            JSON.stringify(output.content.data || {})
        );
        return (
          <pre className="whitespace-pre-wrap text-gray-800 font-mono text-sm">
            <Ansi>{resultText}</Ansi>
          </pre>
        );
      case "display_data":
        return (
          <div>
            {typeof output.content.data?.["text/plain"] !== "undefined" && (
              <pre className="whitespace-pre-wrap text-gray-800 font-mono text-sm">
                <Ansi>{String(output.content.data["text/plain"])}</Ansi>
              </pre>
            )}
            {typeof output.content.data?.["image/png"] !== "undefined" && (
              <img
                src={`data:image/png;base64,${String(
                  output.content.data["image/png"]
                )}`}
                alt="Output"
                className="max-w-full"
              />
            )}
          </div>
        );
      case "error":
        return (
          <div className="font-mono text-sm">
            <div className="font-bold text-red-600 mb-1">
              {output.content.ename}: <Ansi>{output.content.evalue || ""}</Ansi>
            </div>
            <div className="text-xs">
              {output.content.traceback?.map(
                (line: string, lineIdx: number) => (
                  <div key={lineIdx}>
                    <Ansi>{line}</Ansi>
                  </div>
                )
              )}
            </div>
          </div>
        );
      case "status":
        return (
          <div className="text-yellow-600 font-mono text-sm">
            <Ansi>{output.content.text || ""}</Ansi>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`h-full bg-white border-b border-gray-200 ${
        isCollapsed ? "md:hidden" : ""
      }`}
    >
      <div className="h-full flex flex-col">

        {/* Notebook Content Area */}
        <div className="flex-1 overflow-auto bg-gray-50">
          <div ref={codeContainerRef} className="max-w-5xl mx-auto p-6">
            {notebookCells.length > 0 ? (
              <div className="space-y-4">
                {notebookCells.map((cell, idx) => {
                  if (cell.cell_type === "code") {
                    const code = Array.isArray(cell.source)
                      ? cell.source.join("")
                      : cell.source;
                    const hasCode = code.trim().length > 0;
                    const hasContents = cell.metadata?.contents;
                    const isContentOnly = hasContents && !hasCode;
                    const isExecuting = isRunning && executingCellIdx === idx;
                    const isNextToRun =
                      !isRunning &&
                      currentCellIndex === idx &&
                      idx < notebookCells.length &&
                      hasCode; // Only consider cells with actual code for execution (content-only blocks are displayed but not executed)
                    const cellOutputs = getCellOutputs(idx);
                    const hasOutput = cellOutputs.length > 0;

                    // Calculate display index (skip import cells for numbering)
                    const hasBlockId = !!cell.metadata?.id;
                    const displayIdx = hasBlockId
                      ? notebookCells
                          .slice(0, idx)
                          .filter((c) => c.metadata?.id).length
                      : idx;

                    return (
                      <div
                        key={idx}
                        ref={(el) => {
                          cellRefs.current[idx] = el;
                        }}
                        className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden"
                      >
                        {/* Cell Header */}
                        <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs text-gray-500 font-mono">
                              In [{displayIdx}]:
                            </span>
                            {isExecuting && hasCode && (
                              <div className="flex items-center space-x-1">
                                <div className="animate-spin h-3 w-3 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                                <span className="text-xs text-blue-600">
                                  Running
                                </span>
                              </div>
                            )}
                            {isNextToRun && !isExecuting && hasCode && (
                              <div className="flex items-center space-x-1">
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                                <span className="text-xs text-blue-600">
                                  Next
                                </span>
                              </div>
                            )}
                          </div>
                          {typeof cell.metadata?.id !== "undefined" && (
                            <span className="text-xs text-gray-400">
                              {/* Block ID */}
                            </span>
                          )}
                        </div>

                        {/* Code Cell - only show if there's actual code AND showCode is true */}
                        {hasCode && showCode && (
                          <div className="relative">
                            <SyntaxHighlighter
                              language="python"
                              style={oneLight}
                              customStyle={{
                                margin: 0,
                                padding: "1rem",
                                backgroundColor: isExecuting
                                  ? "#fef3c7"
                                  : isNextToRun
                                  ? "#e0f2fe"
                                  : "#ffffff",
                                fontSize: "0.875rem",
                                lineHeight: "1.5",
                              }}
                              showLineNumbers={false}
                              wrapLines={true}
                            >
                              {code}
                            </SyntaxHighlighter>
                          </div>
                        )}

                        {/* Hidden code placeholder when showCode is false but there is code */}
                        {/* {hasCode && !showCode && (
                          <div className="relative">
                            <div className="flex items-center justify-center p-4 bg-gray-100 text-gray-500 text-sm">
                              <span>Code hidden - use "Show Code" toggle to display</span>
                            </div>
                          </div>
                        )} */}

                        {/* Block Contents Display - always shown regardless of showCode state */}
                        {cell.metadata?.contents && (
                          <div className={`${hasCode && !showCode ? 'border-t border-gray-200' : hasCode && showCode ? 'border-t border-gray-200' : ''}`}>
                            <div className="p-4 bg-white">
                              {renderBlockContents(cell.metadata.contents)}
                            </div>
                          </div>
                        )}

                        {/* Cell Output */}
                        {hasOutput && (
                          <div className="border-t border-gray-200">
                            <div className="px-4 py-2 bg-gray-50">
                              <span className="text-xs text-gray-500 font-mono">
                                Out[{displayIdx}]:
                              </span>
                            </div>
                            <div className="p-4 bg-white">
                              <div className="space-y-2">
                                {/* Display outputs for this cell matching the cell index */}
                                {cellOutputs.map((output, outputIdx) => (
                                  <div key={outputIdx}>
                                    {renderOutput(output, outputIdx)}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Running indicator for current cell */}
                        {isExecuting &&
                          isRunning &&
                          currentCellIndex === idx && (
                            <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
                              <span className="animate-pulse text-gray-600">
                                ▊
                              </span>
                            </div>
                          )}
                      </div>
                    );
                  }
                  return null;
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center h-96 bg-white rounded-lg border border-gray-200">
                <p className="text-gray-500 text-center">
                  Python code will appear here
                  <br />
                  when you generate it from blocks
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
