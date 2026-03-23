"use client";

import { useState, useEffect, useRef, useCallback } from "react";

import { useSession } from "next-auth/react";

import { toast } from "sonner";
import { registerBlocks } from "@/lib/blockly/blocks/register";

interface TutorialEditorProps {
  pyBlkCode: string;
  isActive: boolean;
  suspendUpdates?: boolean;
  onPyBlkCodeChange?: (newPyBlkCode: string) => void;
  onProjectReceived?: (project: any) => void;
  onError?: (error: string) => void;
  onEditorStateChange?: (state: {
    handleApply: () => void;
    isApplying: boolean;
    hasUnsavedChanges: boolean;
    hasCode: boolean;
  }) => void;
}

interface APIResponse {
  success: boolean;
  status?: string;
  converted_project?: {
    blocks: any[];
    variables: any[];
  };
  flexBlocks?: any[];
  pyBlockCode?: string;
  errors?: any[];
}

export default function TutorialEditor({
  pyBlkCode,
  isActive,
  suspendUpdates = false,
  onPyBlkCodeChange,
  onProjectReceived,
  onError,
  onEditorStateChange,
}: TutorialEditorProps) {
  const { data: session } = useSession();
  const [editedPyBlkCode, setEditedPyBlkCode] = useState(pyBlkCode);
  const [isApplying, setIsApplying] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const statusDisplayRef = useRef<HTMLDivElement>(null);

  // Helper function to process and format API response for status panel
  const processApiResponse = useCallback((response: any) => {
    let statusText = "";

    if (response.status === 'success') {
      statusText = response.status.toUpperCase();
    } else {
      // Display the status field text
      statusText = response.status?.toUpperCase() || "Unknown status";

      // Process errors array if it exists
      if (response.errors && Array.isArray(response.errors)) {
        const errorItems = response.errors.filter((error: any) =>
          error && typeof error === 'object' && error.severity === 'ERROR'
        );

        if (errorItems.length > 0) {
          statusText += "\n";
          errorItems.forEach((error: any, index: number) => {
            statusText += `${index + 1}) line ${error.line}: ${error.type}, ${JSON.stringify(error.error)}\n`;
          });
        }
      }
    }

    setStatusMessage(statusText);

    // Auto-scroll to bottom after setting message
    setTimeout(() => {
      if (statusDisplayRef.current) {
        statusDisplayRef.current.scrollTop = statusDisplayRef.current.scrollHeight;
      }
    }, 50);
  }, []);

  // Update edited code when pyBlkCode prop changes
  useEffect(() => {
    if (!hasUnsavedChanges && !suspendUpdates) {
      setEditedPyBlkCode(pyBlkCode);
    }
  }, [pyBlkCode, hasUnsavedChanges, suspendUpdates]);

  // Handle text area changes
  const handleTextChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = event.target.value;
    setEditedPyBlkCode(newValue);
    setHasUnsavedChanges(newValue !== pyBlkCode);
  }, [pyBlkCode]);


  // Handle apply button click
  const handleApply = useCallback(async () => {
    if (!editedPyBlkCode.trim()) {
      toast.error("Please enter some PyBlockCode to apply");
      return;
    }

    setIsApplying(true);

    // Clear previous status message
    setStatusMessage("Processing...");

    try {
      // Send to API
      const apiUrl = process.env.NEXT_PUBLIC_BLOCKGEN_URL;
      if (!apiUrl) {
        throw new Error("API URL not configured");
      }

      const response = await fetch(`${apiUrl}/codetoflexblocks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code: editedPyBlkCode,
          userId: session?.user?.id,
        }),
        signal: AbortSignal.timeout(10000), // 10 second timeout
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.detail ||
          errorData.message ||
          `API error: ${response.status} ${response.statusText}`
        );
      }

      const result: APIResponse = await response.json();

      // console.log("result: ", result);

      // Process and display API response in status panel
      processApiResponse(result);

      // If not successful, the status panel already shows the details
      // Don't throw error, just skip further processing
      if (!result.success) {
        return;
      }

      // Register new flex blocks if any
      if (result.flexBlocks && result.flexBlocks.length > 0) {
        try {
          registerBlocks(result.flexBlocks);
        } catch (regError) {
          console.error("Failed to register flex blocks:", regError);
          toast.error("Some blocks could not be registered. Continuing anyway...");
        }
      }

      // Send converted project to parent component for processing
      if (result.success && result.converted_project) {
        onProjectReceived?.(result.converted_project);
      }

      // Update text area with response PyBlockCode
      if (result.pyBlockCode) {
        setEditedPyBlkCode(result.pyBlockCode);
        onPyBlkCodeChange?.(result.pyBlockCode);
      }

      // Only show success toast and clear unsaved changes if API was successful
      setHasUnsavedChanges(false);
      toast.success("Changes applied successfully!");

    } catch (error: any) {
      console.error("Error applying changes:", error);

      // Show specific error message
      const errorMessage = error.name === "AbortError"
        ? "Request timed out. Please try again."
        : error.message || "Failed to apply changes";

      // Display error in status panel
      setStatusMessage(`Error: ${errorMessage}`);

      // Auto-scroll to show error
      setTimeout(() => {
        if (statusDisplayRef.current) {
          statusDisplayRef.current.scrollTop = statusDisplayRef.current.scrollHeight;
        }
      }, 50);

      toast.error(`Failed to apply changes: ${errorMessage}`);
      onError?.(errorMessage);
    } finally {
      setIsApplying(false);
    }
  }, [editedPyBlkCode, onProjectReceived, onPyBlkCodeChange, onError]);

  // Update parent state for toolbar
  useEffect(() => {
    if (onEditorStateChange) {
      onEditorStateChange({
        handleApply,
        isApplying,
        hasUnsavedChanges,
        hasCode: !!editedPyBlkCode.trim(),
      });
    }
  }, [isApplying, hasUnsavedChanges, editedPyBlkCode, onEditorStateChange]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isActive) return;

      // Ctrl+Enter or Cmd+Enter to apply
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        if (!isApplying) {
          handleApply();
        }
      }

      // Escape to focus text area
      if (event.key === "Escape") {
        event.preventDefault();
        textAreaRef.current?.focus();
      }
    };

    if (isActive) {
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isActive, isApplying, handleApply]);

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Upper Section - Tutorial Editor (3/4 height) */}
      <div className="h-3/4 p-4 border-b border-gray-200">
        <textarea
          ref={textAreaRef}
          value={editedPyBlkCode}
          onChange={handleTextChange}
          disabled={isApplying}
          placeholder={pyBlkCode ? "" : "No blocks in workspace"}
          className={`
            w-full h-full resize-none font-mono text-sm
            border border-gray-300 rounded-md p-3
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            overflow-auto
            ${isApplying ? "bg-gray-50 cursor-not-allowed" : "bg-white"}
            ${hasUnsavedChanges ? "border-orange-300" : ""}
          `}
          style={{
            lineHeight: "1.5",
          }}
        />
      </div>

      {/* Lower Section - Status Panel (1/4 height) */}
      <div className="h-1/4 p-4 bg-gray-50">
        <div className="h-full flex flex-col">
          <div className="mb-1">
            <span className="text-sm font-medium text-gray-700">Status Message</span>
          </div>
          <div
            ref={statusDisplayRef}
            className="
              w-full h-full font-mono text-xs
              border border-gray-300 rounded-md p-2
              bg-white text-gray-800
              overflow-auto
              whitespace-pre-wrap
            "
            style={{
              lineHeight: "1.4",
            }}
          >
            {statusMessage || "No status message available"}
          </div>
        </div>
      </div>
    </div>
  );
}