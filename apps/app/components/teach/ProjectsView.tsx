"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Rocket, Folder, Globe, Lock } from "lucide-react";
import { Project } from "@/lib/db/schema";
import DataForm from "@/components/forms/generic/DataForm";
import { projectFormConfig } from "@/components/forms/configs/projectFormConfig";

interface ProjectsViewProps {
  initialSelectedId?: string | null;
  editMode?: "view" | "edit" | "new";
  selectedItemId?: string | null;
  onItemSelect?: (itemId: string | null) => void;
  onSave?: () => void; // Keep for compatibility with other components
  onCancel?: () => void; // Keep for compatibility with other components
  saveRequested?: boolean; // Parent sets this to true to trigger save
  onSaveComplete?: () => void; // Called when save is done
  deleteRequested?: boolean; // Parent sets this to true to trigger delete
  onDeleteComplete?: () => void; // Called when delete is done
}

export default function ProjectsView({
  initialSelectedId,
  editMode = "view",
  selectedItemId,
  onItemSelect,
  onSave,
  onCancel,
  saveRequested = false,
  onSaveComplete,
  deleteRequested = false,
  onDeleteComplete,
}: ProjectsViewProps) {
  const [selectedProject, setSelectedProject] = useState<string | null>(
    initialSelectedId || selectedItemId || null
  );
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentFormData, setCurrentFormData] = useState<Partial<Project>>({});
  const [isFormValid, setIsFormValid] = useState(false);
  const router = useRouter();

  // Update selected project when selectedItemId changes (like ClassesView)
  useEffect(() => {
    const newSelectedId = selectedItemId || initialSelectedId || null;
    if (newSelectedId !== selectedProject) {
      setSelectedProject(newSelectedId);
    }
  }, [initialSelectedId, selectedItemId, selectedProject]);

  // Form data change handler
  const handleFormDataChange = (data: Partial<Project>, isValid: boolean) => {
    setCurrentFormData(data);
    setIsFormValid(isValid);
  };

  // Save handler called by parent teach page
  const performSave = async () => {
    if (!isFormValid) {
      console.error("Form validation failed");
      return;
    }

    if (!currentFormData || Object.keys(currentFormData).length === 0) {
      console.error("No form data available");
      return;
    }

    try {
      const url =
        editMode === "new"
          ? "/api/projects"
          : `/api/projects/${selectedProject}`;
      const method = editMode === "new" ? "POST" : "PATCH";

      console.log("Saving project:", { url, method, data: currentFormData });

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          title: currentFormData.title,
          description: currentFormData.description,
          isPublic: currentFormData.isPublic || false,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to save project: ${response.status} ${errorText}`
        );
      }

      const savedProject = await response.json();
      console.log("Project saved successfully:", savedProject);

      // Refresh projects list
      const projectsResponse = await fetch("/api/projects", {
        cache: "no-store",
        credentials: "include",
      });
      if (projectsResponse.ok) {
        const projectsData = await projectsResponse.json();
        setProjects(projectsData.projects);

        // Update selected project to the saved one for new projects
        if (editMode === "new" && savedProject.project) {
          setSelectedProject(savedProject.project.id);
        }
      }
    } catch (error) {
      console.error("Error saving project:", error);
      throw error;
    }
  };

  // Delete handler called by parent teach page
  const performDelete = async () => {
    if (!selectedProject) {
      console.error("No material selected for deletion");
      return;
    }

    try {
      const url = `/api/materials/${selectedProject}`;

      console.log("Deleting project:", { url, materialId: selectedProject });

      const response = await fetch(url, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to delete material: ${response.status} ${errorText}`
        );
      }

      console.log("Material deleted successfully");

      // Refresh materials list
      const projectsResponse = await fetch("/api/projects");
      if (projectsResponse.ok) {
        const projectsData = await projectsResponse.json();
        setProjects(projectsData.materials);
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      throw error;
    }
  };

  // Handle save request from parent
  useEffect(() => {
    if (saveRequested && (editMode === "new" || editMode === "edit")) {
      performSave()
        .then(() => {
          onSaveComplete?.(); // Notify parent that save completed
        })
        .catch((error) => {
          console.error("Save operation failed:", error);
          onSaveComplete?.(); // Still notify parent even if failed
        });
    }
  }, [saveRequested, editMode, currentFormData, isFormValid]);

  // Handle delete request from parent
  useEffect(() => {
    if (deleteRequested && selectedProject) {
      performDelete()
        .then(() => {
          onDeleteComplete?.(); // Notify parent that delete completed
        })
        .catch((error) => {
          console.error("Delete operation failed:", error);
          onDeleteComplete?.(); // Still notify parent even if failed
        });
    }
  }, [deleteRequested, selectedProject]);

  const handleItemSelect = (projectId: string) => {
    setSelectedProject(projectId);
    onItemSelect?.(projectId);
  };

  const getSelectedProject = (): Project | undefined => {
    return projects.find((p) => p.id === selectedProject);
  };

  const renderRightPanel = () => {
    if (editMode === "new") {
      return (
        <DataForm
          mode="create"
          config={projectFormConfig}
          onDataChange={handleFormDataChange}
        />
      );
    } else if (editMode === "edit" && selectedProject) {
      const project = getSelectedProject();
      if (!project) {
        return <EmptyState />;
      }
      return (
        <DataForm
          mode="edit"
          config={projectFormConfig}
          data={project}
          onDataChange={handleFormDataChange}
        />
      );
    } else if (selectedProject) {
      const project = getSelectedProject();
      if (!project) {
        return <EmptyState />;
      }
      return (
        <div className="bg-white h-full">
          <div className="p-6">
            {/* Title row with Open in Workspace button */}
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-3xl font-bold text-gray-900 flex-1 mr-4">
                {project.title}
              </h1>
              <button
                onClick={() => router.push(`/workspace?project=${project.id}`)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex-shrink-0"
              >
                Open in Workspace
              </button>
            </div>

            {/* Description */}
            {project.description && (
              <p className="text-gray-600 text-lg leading-relaxed mb-6">
                {project.description}
              </p>
            )}
          </div>
        </div>
      );
    }
    return <EmptyState />;
  };

  // Fetch user's projects
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const response = await fetch("/api/projects");
        if (!response.ok) {
          throw new Error("Failed to fetch projects");
        }
        const data = await response.json();
        setProjects(data.projects);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  // Filter projects based on search query
  const filteredProjects = projects.filter((project) => {
    const matchesSearch =
      !searchQuery ||
      project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (project.description &&
        project.description.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesSearch;
  });

  const ProjectListItem = ({
    project,
    isSelected,
    onClick,
  }: {
    project: Project;
    isSelected: boolean;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      className={`w-full text-left p-3 rounded-lg transition-colors ${
        isSelected
          ? "bg-blue-50 border-blue-200 border"
          : "hover:bg-gray-50 border border-transparent"
      }`}
    >
      <div className="flex items-start space-x-3">
        <Rocket className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <h3
            className={`font-medium ${
              isSelected ? "text-blue-900" : "text-gray-900"
            }`}
          >
            {project.title}
          </h3>
          {project.description && (
            <p
              className={`text-sm mt-1 line-clamp-2 ${
                isSelected ? "text-blue-600" : "text-gray-600"
              }`}
            >
              {project.description.length > 100
                ? `${project.description.substring(0, 100)}...`
                : project.description}
            </p>
          )}
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-500">
              Updated {new Date(project.updatedAt).toLocaleDateString()}
            </span>
            <span
              className={`text-xs px-2 py-1 rounded-full ${
                project.isPublic
                  ? "bg-green-100 text-green-800"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              {project.isPublic ? <span className="flex items-center gap-1"><Globe className="w-3 h-3" />Public</span> : <span className="flex items-center gap-1"><Lock className="w-3 h-3" />Private</span>}
            </span>
          </div>
        </div>
      </div>
    </button>
  );

  const EmptyState = () => (
    <div className="p-6 h-full flex items-center justify-center">
      <div className="text-center">
        <Folder className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Select a project
        </h3>
        <p className="text-gray-600">
          Choose a project from the list to view and edit its details
        </p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-gray-600">Loading projects...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-red-600">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Left Navigation Panel */}
      <div className="w-1/4 bg-white border-r border-gray-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Projects List */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredProjects.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm">
                {searchQuery
                  ? "No projects match your search"
                  : "No projects yet"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProjects.map((project) => (
                <ProjectListItem
                  key={project.id}
                  project={project}
                  isSelected={selectedProject === project.id}
                  onClick={() => handleItemSelect(project.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Content Panel */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        {renderRightPanel()}
      </div>
    </div>
  );
}
