"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type BlockStats } from "./UserMenu";
import BlocksSettings from "./BlocksSettings";

interface SystemSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  blockStats: BlockStats[];
  isLoading: boolean;
  onRefreshBlockStats: () => void;
}

type SettingsTab = "blocks" | "jupyter";

export default function SystemSettingsModal({
  isOpen,
  onClose,
  blockStats,
  isLoading,
  onRefreshBlockStats,
}: SystemSettingsModalProps) {
  const portalRef = useRef<HTMLElement | null>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>("blocks");

  useEffect(() => {
    portalRef.current = document.body;
  }, []);

  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscapeKey);
    }

    return () => {
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !portalRef.current) return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl w-[800px] h-[600px] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-2xl font-semibold text-gray-900">
            System Settings
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close modal"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200 px-4">
          <button
            onClick={() => setActiveTab("blocks")}
            className={`px-6 py-3 text-sm font-medium ${
              activeTab === "blocks"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Blocks
          </button>
          <button
            onClick={() => setActiveTab("jupyter")}
            className={`px-6 py-3 text-sm font-medium ${
              activeTab === "jupyter"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Jupyter Server
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-hidden px-6 py-4">
          {/* Blocks Tab */}
          {activeTab === "blocks" && (
            <BlocksSettings
              blockStats={blockStats}
              isLoading={isLoading}
              onRefreshBlockStats={onRefreshBlockStats}
            />
          )}

          {/* Jupyter Server Tab */}
          {activeTab === "jupyter" && (
            <div className="flex items-center justify-center py-12">
              <div className="text-gray-500">
                Jupyter Server settings coming soon...
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    portalRef.current
  );
}
