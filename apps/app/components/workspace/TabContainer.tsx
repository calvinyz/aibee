"use client";

import React from "react";
import { SquarePenIcon, SquarePlayIcon, StepForwardIcon, FastForwardIcon, CircleSlashIcon, OctagonXIcon, SquareCodeIcon } from "lucide-react";

interface TabContainerProps {
  activeTab: "runner" | "editor";
  onTabChange: (tab: "runner" | "editor") => void;
  runnerComponent: React.ReactNode;
  editorComponent: React.ReactNode;
  className?: string;
  // Show code props
  showCode: boolean;
  onShowCodeChange: (showCode: boolean) => void;
  // Runner toolbar props
  runnerProps?: {
    handleRunStep: () => void;
    handleRunAll: () => void;
    handleClear: () => void;
    handleStop: () => void;
    reconnect: () => void;
    isRunning: boolean;
    isReconnecting: boolean;
    isConnected: boolean;
    notebookCells: any[];
    currentCellIndex: number;
    connectionState: string;
  };
  // Tutorial Editor props
  editorProps?: {
    handleApply: () => void;
    isApplying: boolean;
    hasUnsavedChanges: boolean;
    hasCode: boolean;
  };
}

export default function TabContainer({
  activeTab,
  onTabChange,
  runnerComponent,
  editorComponent,
  className = "",
  showCode,
  onShowCodeChange,
  runnerProps,
  editorProps,
}: TabContainerProps) {

  // Handle tab switching
  const handleTabClick = (tab: "runner" | "editor") => {
    if (tab === activeTab) return;
    onTabChange(tab);
  };



  // Action button component matching teach page styling
  const ActionButton = ({
    onClick,
    disabled,
    variant = 'default',
    title,
    children,
  }: {
    onClick: () => void;
    disabled?: boolean;
    variant?: 'default' | 'primary' | 'secondary' | 'danger';
    title?: string;
    children: React.ReactNode;
  }) => {
    const getButtonClasses = () => {
      const baseClasses = 'p-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center';

      if (disabled) {
        return `${baseClasses} text-gray-400 bg-gray-100 cursor-not-allowed opacity-50`;
      }

      switch (variant) {
        case 'primary':
          return `${baseClasses} text-white bg-blue-600 hover:bg-blue-700`;
        case 'secondary':
          return `${baseClasses} text-gray-600 bg-gray-200 hover:bg-gray-300`;
        case 'danger':
          return `${baseClasses} text-white bg-red-600 hover:bg-red-700`;
        default:
          return `${baseClasses} text-gray-700 bg-white border border-gray-300 hover:bg-gray-50`;
      }
    };

    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className={getButtonClasses()}
        title={title}
      >
        {children}
      </button>
    );
  };

  return (
    <div className={`h-full flex flex-col bg-white ${className}`}>
      {/* Tab Navigation */}
      <div className="bg-white border-b-2 border-gray-200 shadow-sm">
        <div className="flex justify-between items-center">
          {/* Left side - Tabs */}
          <div className="flex space-x-0">
          {/* Runner Tab */}
          <button
            onClick={() => handleTabClick("runner")}
            className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
              activeTab === "runner"
                ? "text-blue-600 border-blue-600 bg-blue-50"
                : "text-gray-600 border-transparent hover:text-gray-900 hover:border-gray-300"
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <SquarePlayIcon className="w-4 h-4" /> <span>Runner</span>
            </div>
          </button>

          {/* Tutorial Editor Tab */}
          <button
            onClick={() => handleTabClick("editor")}
            className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
              activeTab === "editor"
                ? "text-blue-600 border-blue-600 bg-blue-50"
                : "text-gray-600 border-transparent hover:text-gray-900 hover:border-gray-300"
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <SquarePenIcon className="w-4 h-4" />
              <span>Editor</span>
            </div>
          </button>
          </div>

          {/* Right side - Runner Toolbar (only visible when Runner tab is active) */}
          {activeTab === "runner" && runnerProps && (
            <div className="flex items-center space-x-2 px-6 py-3">
            {/* Show Code Switch - always available when runner tab is active */}
            <div className="flex items-center space-x-2 mr-2">
              <SquareCodeIcon className="w-6 h-6 text-gray-600" />
              <button
                onClick={() => onShowCodeChange(!showCode)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                  showCode ? 'bg-blue-600' : 'bg-gray-300'
                }`}
                title={showCode ? 'Hide Python code in cells' : 'Show Python code in cells'}
                aria-label={showCode ? 'Hide Python code in cells' : 'Show Python code in cells'}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-transform duration-200 ease-in-out ${
                    showCode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <ActionButton
              onClick={runnerProps.handleRunStep}
              disabled={
                runnerProps.isRunning ||
                runnerProps.isReconnecting ||
                runnerProps.notebookCells.length === 0 ||
                runnerProps.currentCellIndex >= runnerProps.notebookCells.length
              }
              variant="primary"
              title={
                runnerProps.isReconnecting
                  ? "Reconnecting to kernel..."
                  : !runnerProps.isConnected
                  ? "Click to connect and run"
                  : runnerProps.currentCellIndex >= runnerProps.notebookCells.length
                  ? "No more cells to run"
                  : "Run next cell"
              }
            >
              <StepForwardIcon className="w-4 h-4" />
            </ActionButton>

            <ActionButton
              onClick={runnerProps.handleRunAll}
              disabled={
                runnerProps.isRunning ||
                runnerProps.isReconnecting ||
                runnerProps.notebookCells.length === 0
              }
              variant="secondary"
              title={
                runnerProps.isReconnecting
                  ? "Reconnecting to kernel..."
                  : !runnerProps.isConnected
                  ? "Click to connect and run all"
                  : "Run all cells"
              }
            >
              <FastForwardIcon className="w-4 h-4" />
            </ActionButton>

            <ActionButton
              onClick={runnerProps.handleClear}
              variant="default"
              title="Clear output"
            >
              <CircleSlashIcon className="w-4 h-4" />
            </ActionButton>

            <ActionButton
              onClick={runnerProps.handleStop}
              disabled={!runnerProps.isRunning}
              variant="danger"
              title="Stop execution"
            >
              <OctagonXIcon className="w-4 h-4" />
            </ActionButton>

            {/* Extra spacing before reconnect and status */}
            <div className="flex items-center space-x-2 ml-2">

              <div className="flex items-center text-gray-600 w-28">
                {runnerProps.connectionState === "connected" && (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <div className="text-sm">Connected</div>
                  </div>
                )}
                {runnerProps.connectionState === "connecting" && (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 rounded-full bg-yellow-400" />
                    <div className="text-sm">Connecting...</div>
                  </div>
                )}
                {runnerProps.connectionState === "reconnecting" && (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 rounded-full bg-orange-500" />
                    <div className="text-sm">Reconnecting...</div>
                  </div>
                )}
                {runnerProps.connectionState === "disconnected" && (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    <ActionButton onClick={runnerProps.reconnect} variant="primary" title="Reconnect to kernel">
                      <span className="text-sm text-white">Reconnect</span>
                    </ActionButton>
                  </div>
                )}
                {runnerProps.connectionState === "error" && (
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    <div className="text-sm">Connection Error</div>
                  </div>
                )}
                {/* {runnerProps.notebookCells.length > 0 &&
                  ` - Cell ${runnerProps.currentCellIndex + 1}/${runnerProps.notebookCells.length}`} */}
              </div>
            </div>
            </div>
          )}

          {/* Right side - Editor Toolbar (only visible when Editor tab is active) */}
          {activeTab === "editor" && editorProps && (
            <div className="flex items-center space-x-3 px-6 py-3">
            {/* Unsaved changes indicator */}
            {editorProps.hasUnsavedChanges && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                <div className="w-1.5 h-1.5 bg-orange-400 rounded-full mr-1"></div>
                Unsaved changes
              </span>
            )}

            {/* Apply button */}
            <button
              onClick={editorProps.handleApply}
              disabled={editorProps.isApplying || (editorProps.hasCode && !editorProps.hasUnsavedChanges)}
              className={`
                px-6 py-2 rounded-md font-medium text-sm
                transition-all duration-200 flex items-center space-x-2
                ${
                  editorProps.isApplying || (editorProps.hasCode && !editorProps.hasUnsavedChanges)
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : editorProps.hasUnsavedChanges
                    ? "bg-orange-600 hover:bg-orange-700 text-white shadow-md"
                    : "bg-blue-600 hover:bg-blue-700 text-white shadow-md"
                }
              `}
            >
              {editorProps.isApplying ? (
                <>
                  <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                  <span>Applying...</span>
                </>
              ) : (
                "Apply"
              )}
            </button>
            </div>
          )}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 relative overflow-hidden">
        {/* Runner Content */}
        <div
          className={`
            absolute inset-0
            ${activeTab === "runner" ? "block" : "hidden"}
          `}
        >
          {runnerComponent}
        </div>

        {/* Editor Content */}
        <div
          className={`
            absolute inset-0
            ${activeTab === "editor" ? "block" : "hidden"}
          `}
        >
          {editorComponent}
        </div>
      </div>
    </div>
  );
}
