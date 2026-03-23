"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { signOut } from "next-auth/react";
import SystemSettingsModal from "./SystemSettings";
import UserSettingsModal from "./UserSettings";
import type { Session } from "next-auth";

export interface BlockStats {
  module: string;
  version: string;
  count: number;
  updatedAt: string;
}

interface UserMenuProps {
  session: Session;
}

export default function UserMenu({ session }: UserMenuProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isUserSettingsOpen, setIsUserSettingsOpen] = useState(false);
  const [isSystemSettingsOpen, setIsSystemSettingsOpen] = useState(false);
  const [blockStats, setBlockStats] = useState<BlockStats[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  const openUserSettings = () => {
    setIsDropdownOpen(false);
    setIsUserSettingsOpen(true);
  };

  const openSystemSettings = async () => {
    setIsDropdownOpen(false);
    setIsSystemSettingsOpen(true);
    await refreshBlockStats();
  };

  const refreshBlockStats = async () => {
    setIsLoadingStats(true);
    try {
      const response = await fetch('/api/blocks?type=stats');
      if (!response.ok) {
        throw new Error('Failed to fetch block stats');
      }
      const data = await response.json();
      setBlockStats(data.stats || []);
    } catch (error) {
      console.error("Failed to fetch block stats:", error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        <div className="flex items-center space-x-2">
          <button
            onClick={toggleDropdown}
            className="flex items-center space-x-1 p-2 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="User menu"
            aria-expanded={isDropdownOpen}
          >
            {session.user?.image ? (
              <Image
                src={session.user.image}
                alt={session.user.name || "User profile"}
                width={32}
                height={32}
                className="rounded-full"
              />
            ) : (
              <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium text-lg">
                {session.user?.name?.[0]?.toUpperCase() ||
                  session.user?.email?.[0]?.toUpperCase() ||
                  "U"}
              </div>
            )}
            <svg
              className={`w-4 h-4 text-gray-500 transition-transform ${
                isDropdownOpen ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>

        {/* Dropdown Menu */}
        {isDropdownOpen && (
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
            {/* User Info with Profile Image */}
            <div className="px-4 py-3 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {session.user?.name || "User"}
                  </p>
                </div>
              </div>
            </div>

            {/* Menu Items */}
            <button
              onClick={openUserSettings}
              className="block w-full text-left px-4 py-2 mt-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            >
              User Settings
            </button>

            {/* Divider */}
            <hr className="my-2 border-gray-200" />

            <button
              onClick={openSystemSettings}
              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            >
              System Settings
            </button>

            {/* Divider */}
            <hr className="my-2 border-gray-200" />

            {/* Sign Out */}
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                signOut({ callbackUrl: "/login" });
              }}
              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Sign out
            </button>
          </div>
        )}
      </div>

      {/* User Settings Modal */}
      <UserSettingsModal
        isOpen={isUserSettingsOpen}
        onClose={() => setIsUserSettingsOpen(false)}
        session={session}
      />

      {/* System Settings Modal */}
      <SystemSettingsModal
        isOpen={isSystemSettingsOpen}
        onClose={() => setIsSystemSettingsOpen(false)}
        blockStats={blockStats}
        isLoading={isLoadingStats}
        onRefreshBlockStats={refreshBlockStats}
      />
    </>
  );
}