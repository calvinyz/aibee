"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Rocket, Globe, Lock } from "lucide-react";

interface Project {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  jsonData: any;
}

interface ProjectsViewProps {
  initialSelectedId?: string | null;
}

export default function ProjectsView({ initialSelectedId }: ProjectsViewProps) {
  const [selectedProject, setSelectedProject] = useState<string | null>(initialSelectedId || null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  // Update selected project when initialSelectedId changes
  useEffect(() => {
    if (initialSelectedId) {
      setSelectedProject(initialSelectedId);
    }
  }, [initialSelectedId]);

  // Fetch user's projects
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/projects');
        if (!response.ok) {
          throw new Error('Failed to fetch projects');
        }
        const data = await response.json();
        setProjects(data.projects);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  // Filter projects based on search query
  const filteredProjects = projects.filter(project => {
    const matchesSearch = !searchQuery ||
      project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (project.description && project.description.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesSearch;
  });

  const ProjectListItem = ({
    project,
    isSelected,
    onClick
  }: {
    project: Project;
    isSelected: boolean;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      className={`w-full text-left p-3 rounded-lg transition-colors ${
        isSelected
          ? 'bg-blue-50 border-blue-200 border'
          : 'hover:bg-gray-50 border border-transparent'
      }`}
    >
      <div className="flex items-start space-x-3">
        <Rocket className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <h3 className={`font-medium ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
            {project.title}
          </h3>
          {project.description && (
            <p className={`text-sm mt-1 line-clamp-2 ${isSelected ? 'text-blue-600' : 'text-gray-600'}`}>
              {project.description.length > 100
                ? `${project.description.substring(0, 100)}...`
                : project.description
              }
            </p>
          )}
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-500">
              Updated {new Date(project.updatedAt).toLocaleDateString()}
            </span>
            <span className={`text-xs px-2 py-1 rounded-full ${
              project.isPublic
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}>
              {project.isPublic ? <span className="flex items-center gap-1"><Globe className="w-3 h-3" />Public</span> : <span className="flex items-center gap-1"><Lock className="w-3 h-3" />Private</span>}
            </span>
          </div>
        </div>
      </div>
    </button>
  );

  const ProjectDetails = ({ projectId }: { projectId: string }) => {
    const project = projects.find(p => p.id === projectId);

    if (!project) {
      return (
        <div className="p-6">
          <p className="text-gray-500">Project not found</p>
        </div>
      );
    }

    const openInWorkspace = () => {
      router.push(`/workspace?project=${project.id}`);
    };

    const blockCount = project.jsonData?.blocks?.length || 0;
    const connectionCount = project.jsonData?.connections?.length || 0;
    const variableCount = project.jsonData?.variables?.length || 0;

    return (
      <div className="p-6">
        {/* Project Header */}
        <div className="flex justify-between items-start mb-6">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900">{project.title}</h1>
            {project.description && (
              <p className="text-gray-600 mt-2">{project.description}</p>
            )}
            <div className="flex items-center space-x-4 mt-4 text-sm text-gray-500">
              <span>Created: {new Date(project.createdAt).toLocaleDateString()}</span>
              <span>Updated: {new Date(project.updatedAt).toLocaleDateString()}</span>
              <span className={`px-2 py-1 rounded-full ${
                project.isPublic
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {project.isPublic ? <span className="flex items-center gap-1"><Globe className="w-3 h-3" />Public</span> : <span className="flex items-center gap-1"><Lock className="w-3 h-3" />Private</span>}
              </span>
            </div>
          </div>

          {/* Only Open in Workspace button for students - no edit/delete */}
          <div className="flex space-x-2 ml-4">
            <button
              onClick={openInWorkspace}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Open in Workspace
            </button>
          </div>
        </div>

        {/* Project Preview */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold mb-3">Project Preview</h3>
          <div className="bg-gray-50 rounded-lg p-4 min-h-[200px] flex items-center justify-center">
            <span className="text-gray-500">Block diagram preview would go here</span>
          </div>
        </div>
      </div>
    );
  };

  const EmptyState = () => (
    <div className="p-6 h-full flex items-center justify-center">
      <div className="text-center">
        <Rocket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {projects.length === 0 ? 'No projects yet' : 'Select a project'}
        </h3>
        <p className="text-gray-600">
          {projects.length === 0
            ? 'Create your first project or import projects from your instructor.'
            : 'Choose a project from the list to view its details.'
          }
        </p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading projects...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error: {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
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

        {/* Project List */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredProjects.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm">
                {searchQuery
                  ? 'No projects match your search'
                  : 'No projects yet'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProjects.map((project) => (
                <ProjectListItem
                  key={project.id}
                  project={project}
                  isSelected={selectedProject === project.id}
                  onClick={() => setSelectedProject(project.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Content Panel with Auto Vertical Scroll */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        {selectedProject ? (
          <ProjectDetails projectId={selectedProject} />
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  );
}