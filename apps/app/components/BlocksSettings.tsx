"use client";

import { useState } from "react";
import { toast } from "sonner";
import { type BlockStats } from "./UserMenu";

interface BlocksSettingsProps {
  blockStats: BlockStats[];
  isLoading: boolean;
  onRefreshBlockStats: () => void;
}

export default function BlocksSettings({
  blockStats,
  isLoading,
  onRefreshBlockStats,
}: BlocksSettingsProps) {
  const [updatingModule, setUpdatingModule] = useState<string | null>(null);
  const [deletingModule, setDeletingModule] = useState<string | null>(null);
  const [newModuleName, setNewModuleName] = useState<string>("");
  const [isAdding, setIsAdding] = useState<boolean>(false);

  const handleUpdate = async (moduleName: string) => {
    setUpdatingModule(moduleName);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_BLOCKGEN_URL;
      const response = await fetch(`${apiUrl}/module`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ module: moduleName }),
      });

      if (!response.ok) {
        throw new Error("Failed to update module");
      }

      toast.success(`Module ${moduleName} updated successfully`);
      onRefreshBlockStats();
    } catch (error) {
      console.error("Error updating module:", error);
      toast.error(`Failed to update module ${moduleName}`);
    } finally {
      setUpdatingModule(null);
    }
  };

  const handleDelete = async (moduleName: string, version: string) => {
    const moduleKey = `${moduleName}-${version}`;
    setDeletingModule(moduleKey);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_BLOCKGEN_URL;
      const response = await fetch(
        `${apiUrl}/module/${moduleName}/${version}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete module");
      }

      toast.success(`Module ${moduleName} (${version}) deleted successfully`);
      onRefreshBlockStats();
    } catch (error) {
      console.error("Error deleting module:", error);
      toast.error(`Failed to delete module ${moduleName} (${version})`);
    } finally {
      setDeletingModule(null);
    }
  };

  const handleAdd = async () => {
    if (!newModuleName.trim()) {
      toast.error("Please enter a module name");
      return;
    }

    setIsAdding(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_BLOCKGEN_URL;
      const response = await fetch(`${apiUrl}/module`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ module: newModuleName.trim() }),
      });

      if (!response.ok) {
        throw new Error("Failed to add module");
      }

      toast.success(`Module ${newModuleName} added successfully`);
      setNewModuleName("");
      onRefreshBlockStats();
    } catch (error) {
      console.error("Error adding module:", error);
      toast.error(`Failed to add module ${newModuleName}`);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {isLoading ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-gray-500 text-sm">
            Loading block statistics...
          </div>
        </div>
      ) : (
        <div className="overflow-y-auto h-full">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-3 font-semibold text-gray-700 w-1/4">
                  Module
                </th>
                <th className="text-left py-3 px-3 font-semibold text-gray-700 w-16">
                  Version
                </th>
                <th className="text-right py-3 px-3 font-semibold text-gray-700 w-20">
                  #
                </th>
                <th className="text-left py-3 px-3 font-semibold text-gray-700 w-2/7">
                  Last Updated
                </th>
                <th className="text-center py-3 px-3 font-semibold text-gray-700 w-1/4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-200 bg-blue-50">
                <td className="py-3 px-3">
                  <input
                    type="text"
                    value={newModuleName}
                    onChange={(e) => setNewModuleName(e.target.value)}
                    placeholder="Enter module name"
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isAdding}
                  />
                </td>
                <td className="py-3 px-3 text-gray-400">-</td>
                <td className="py-3 px-3 text-right text-gray-400">-</td>
                <td className="py-3 px-3 text-gray-400">-</td>
                <td className="py-3 px-3 text-center">
                  <button
                    onClick={handleAdd}
                    disabled={isAdding}
                    className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    {isAdding ? "Adding..." : "Add"}
                  </button>
                </td>
              </tr>
              {blockStats.map((stat, index) => {
                const moduleKey = `${stat.module}-${stat.version}`;
                const isUpdating = updatingModule === stat.module;
                const isDeleting = deletingModule === moduleKey;
                return (
                  <tr
                    key={index}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-3 px-3 text-gray-900">{stat.module}</td>
                    <td className="py-3 px-3 text-gray-600">
                      {stat.version || "N/A"}
                    </td>
                    <td className="py-3 px-3 text-right text-gray-900">
                      {stat.count}
                    </td>
                    <td className="py-3 px-3 text-gray-600">
                      {stat.updatedAt
                        ? new Date(stat.updatedAt).toLocaleString()
                        : "-"}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="flex justify-center gap-2">
                        {stat.module !== "blockly" &&
                          stat.module !== "custom" && 
                          stat.module !== "flex" && (
                            <>
                              <button
                                onClick={() => handleUpdate(stat.module)}
                                disabled={
                                  isUpdating ||
                                  isDeleting ||
                                  stat.module === "blockly" ||
                                  stat.module === "custom" ||
                                  stat.module === "flex"
                                }
                                className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                              >
                                {isUpdating ? "Updating..." : "Update"}
                              </button>
                              <button
                                onClick={() =>
                                  handleDelete(stat.module, stat.version)
                                }
                                disabled={
                                  isUpdating ||
                                  isDeleting ||
                                  stat.module === "blockly" ||
                                  stat.module === "custom" ||
                                  stat.module === "flex"
                                }
                                className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                              >
                                {isDeleting ? "Deleting..." : "Delete"}
                              </button>
                            </>
                          )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
