"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Filter, GraduationCap, Globe, Lock } from "lucide-react";
import TutorialCreateForm, { type TutorialFormData } from "./TutorialCreateForm";
import TutorialEditForm from "./TutorialEditForm";
import TutorialDisplayView from "./TutorialDisplayView";

interface Tutorial {
  id: string;
  title: string;
  description: string;
  tags: string[] | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TutorialsViewProps {
  initialSelectedId?: string | null;
  editMode?: 'view' | 'edit' | 'new';
  selectedItemId?: string | null;
  onItemSelect?: (itemId: string | null) => void;
  onSave?: () => void; // Keep for compatibility with other components
  onCancel?: () => void; // Keep for compatibility with other components
  saveRequested?: boolean; // Parent sets this to true to trigger save
  onSaveComplete?: () => void; // Called when save is done
  deleteRequested?: boolean; // Parent sets this to true to trigger delete
  onDeleteComplete?: () => void; // Called when delete is done
}

type ViewMode = 'list' | 'create' | 'edit' | 'display';

export default function TutorialsView({
  initialSelectedId,
  editMode = 'view',
  selectedItemId,
  onItemSelect,
  onSave,
  onCancel,
  saveRequested = false,
  onSaveComplete,
  deleteRequested = false,
  onDeleteComplete
}: TutorialsViewProps) {
  const [selectedTutorial, setSelectedTutorial] = useState<string | null>(initialSelectedId || selectedItemId || null);
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (editMode === 'new') return 'create';
    if (editMode === 'edit') return 'edit';
    if (selectedTutorial) return 'display';
    return 'list';
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [currentFormData, setCurrentFormData] = useState<TutorialFormData | null>(null);
  const [isFormValid, setIsFormValid] = useState(false);
  const router = useRouter();

  // Update selected tutorial when initialSelectedId or selectedItemId changes
  useEffect(() => {
    const newSelectedId = initialSelectedId || selectedItemId;
    if (newSelectedId) {
      setSelectedTutorial(newSelectedId);
      setViewMode('display');
    }
  }, [initialSelectedId, selectedItemId]);

  // Update view mode when editMode changes
  useEffect(() => {
    if (editMode === 'new') {
      setViewMode('create');
    } else if (editMode === 'edit' && selectedTutorial) {
      setViewMode('edit');
    } else if (editMode === 'view' && selectedTutorial) {
      setViewMode('display');
    } else if (editMode === 'view' && !selectedTutorial) {
      setViewMode('list');
    }
  }, [editMode, selectedTutorial]);

  // Fetch user's tutorials
  useEffect(() => {
    fetchTutorials();
  }, []);

  // Perform save operation
  const performSave = async () => {
    if (!isFormValid) {
      console.error('Form validation failed');
      return;
    }

    if (!currentFormData || Object.keys(currentFormData).length === 0) {
      console.error('No form data available');
      return;
    }

    try {
      const url = editMode === 'new' ? '/api/tutorials' : `/api/tutorials/${selectedTutorial}`;
      const method = editMode === 'new' ? 'POST' : 'PATCH';

      console.log('Saving tutorial:', { url, method, data: currentFormData });

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(currentFormData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save tutorial');
      }

      const data = await response.json();
      console.log('Tutorial saved successfully:', data);

      // Refresh tutorials list
      await fetchTutorials();

      // Update selected tutorial and view mode
      if (editMode === 'new') {
        setSelectedTutorial(data.tutorial.id);
        onItemSelect?.(data.tutorial.id);
      }

      setViewMode('display');
      setCurrentFormData(null);
      setIsFormValid(false);

    } catch (error) {
      console.error('Save operation failed:', error);
      throw error;
    }
  };

  // Handle save request from parent
  useEffect(() => {
    console.log('Save effect triggered:', { saveRequested, editMode, viewMode, hasFormData: !!currentFormData, isFormValid });

    if (saveRequested && (editMode === 'new' || editMode === 'edit')) {
      console.log('Performing save with data:', currentFormData);
      performSave()
        .then(() => {
          console.log('Save completed successfully');
          onSaveComplete?.(); // Notify parent that save completed
        })
        .catch((error) => {
          console.error('Save operation failed:', error);
          onSaveComplete?.(); // Still notify parent even if failed
        });
    }
  }, [saveRequested, editMode, currentFormData, isFormValid]);

  // Perform delete operation
  const performDelete = async () => {
    if (!selectedTutorial) {
      console.error('No tutorial selected for deletion');
      return;
    }

    try {
      const response = await fetch(`/api/tutorials/${selectedTutorial}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete tutorial');
      }

      console.log('Tutorial deleted successfully');

      // Refresh tutorials list
      await fetchTutorials();

      // Reset selection
      setSelectedTutorial(null);
      setViewMode('list');
      setCurrentFormData(null);
      setIsFormValid(false);
      onItemSelect?.(null);

    } catch (error) {
      console.error('Error deleting tutorial:', error);
      throw error;
    }
  };

  // Handle delete request from parent
  useEffect(() => {
    if (deleteRequested && selectedTutorial) {
      performDelete()
        .then(() => {
          onDeleteComplete?.(); // Notify parent that delete completed
        })
        .catch((error) => {
          console.error('Delete operation failed:', error);
          onDeleteComplete?.(); // Still notify parent even if failed
        });
    }
  }, [deleteRequested, selectedTutorial]);

  // Handle form data changes
  const handleFormDataChange = (data: TutorialFormData, isValid: boolean) => {
    console.log('Form data changed:', { data, isValid });
    setCurrentFormData(data);
    setIsFormValid(isValid);
  };

  // Handle cancel operation
  const handleCancel = () => {
    if (selectedTutorial) {
      setViewMode('display');
    } else {
      setViewMode('list');
    }
    setCurrentFormData(null);
    setIsFormValid(false);
    onCancel?.();
  };

  const fetchTutorials = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/tutorials?type=user');
      if (!response.ok) {
        throw new Error('Failed to fetch tutorials');
      }
      const data = await response.json();
      setTutorials(data.tutorials);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };



  const handleOpenInWorkspace = (tutorialId: string) => {
    router.push(`/workspace?tutorial=${tutorialId}`);
  };

  // Filter tutorials based on search and tags
  const filteredTutorials = tutorials.filter(tutorial => {
    const matchesSearch = !searchQuery ||
      tutorial.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tutorial.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTags = filterTags.length === 0 ||
      (tutorial.tags && tutorial.tags.some(tag => filterTags.includes(tag)));

    return matchesSearch && matchesTags;
  });

  // Get all unique tags for filtering
  const allTags = Array.from(new Set(tutorials.flatMap(t => t.tags || [])));

  const TutorialListItem = ({
    tutorial,
    isSelected,
    onClick
  }: {
    tutorial: Tutorial;
    isSelected: boolean;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 rounded-lg transition-colors ${
        isSelected
          ? 'bg-blue-50 border-blue-200 border'
          : 'hover:bg-gray-50 border border-transparent'
      }`}
    >
      <div className="flex items-start space-x-3">
        <GraduationCap className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <h3 className={`font-medium ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
            {tutorial.title}
          </h3>
          <p className={`text-sm mt-1 line-clamp-2 ${isSelected ? 'text-blue-600' : 'text-gray-600'}`}>
            {tutorial.description.length > 100
              ? `${tutorial.description.substring(0, 100)}...`
              : tutorial.description
            }
          </p>
          {tutorial.tags && tutorial.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {tutorial.tags.slice(0, 3).map((tag, index) => (
                <span key={index} className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                  {tag}
                </span>
              ))}
              {tutorial.tags.length > 3 && (
                <span className="text-xs text-gray-500">+{tutorial.tags.length - 3} more</span>
              )}
            </div>
          )}
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-500">
              Updated {new Date(tutorial.updatedAt).toLocaleDateString()}
            </span>
            <span className={`text-xs px-2 py-1 rounded-full ${
              tutorial.isPublic
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}>
              {tutorial.isPublic ? <span className="flex items-center gap-1"><Globe className="w-3 h-3" />Public</span> : <span className="flex items-center gap-1"><Lock className="w-3 h-3" />Private</span>}
            </span>
          </div>
        </div>
      </div>
    </button>
  );

  const EmptyState = () => (
    <div className="p-6 h-full flex items-center justify-center">
      <div className="text-center max-w-md">
        <GraduationCap className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {viewMode === 'list' && tutorials.length === 0
            ? 'No tutorials yet'
            : 'Select a tutorial'
          }
        </h3>
        <p className="text-gray-600 mb-4">
          {viewMode === 'list' && tutorials.length === 0
            ? 'Create your first tutorial to get started with structured learning experiences.'
            : 'Choose a tutorial from the list to view and edit, or create a new one.'
          }
        </p>
      </div>
    </div>
  );

  const renderRightPanel = () => {
    if (loading) {
      return (
        <div className="h-full flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading tutorials...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="h-full flex items-center justify-center">
          <div className="text-center">
            <p className="text-red-600 mb-4">Error: {error}</p>
            <button
              onClick={fetchTutorials}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    switch (viewMode) {
      case 'create':
        return (
          <TutorialCreateForm
            onSave={async () => {}} // Empty async function - parent handles saving
            onCancel={handleCancel}
            onDataChange={handleFormDataChange}
          />
        );

      case 'edit':
        if (!selectedTutorial) return <EmptyState />;
        return (
          <TutorialEditForm
            tutorialId={selectedTutorial}
            onSave={async () => {}} // Empty async function - parent handles saving
            onCancel={handleCancel}
            onDataChange={handleFormDataChange}
          />
        );

      case 'display':
        if (!selectedTutorial) return <EmptyState />;
        return (
          <TutorialDisplayView
            tutorialId={selectedTutorial}
            onEdit={() => {}} // Empty function - parent handles editing
            onDelete={() => {}} // Empty function - parent handles deleting
            onOpenInWorkspace={handleOpenInWorkspace}
          />
        );

      default:
        return <EmptyState />;
    }
  };

  // Default list view with sidebar layout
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
              placeholder="Search tutorials..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Tag Filters */}
          {allTags.length > 0 && (
            <div className="mt-3">
              <div className="flex flex-wrap gap-1">
                {allTags.map(tag => (
                  <button
                    key={tag}
                    onClick={() => {
                      setFilterTags(prev =>
                        prev.includes(tag)
                          ? prev.filter(t => t !== tag)
                          : [...prev, tag]
                      );
                    }}
                    className={`text-xs px-2 py-1 rounded-full transition-colors ${
                      filterTags.includes(tag)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Tutorial List */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredTutorials.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm">
                {searchQuery || filterTags.length > 0
                  ? 'No tutorials match your filters'
                  : 'No tutorials yet'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTutorials.map((tutorial) => (
                <TutorialListItem
                  key={tutorial.id}
                  tutorial={tutorial}
                  isSelected={selectedTutorial === tutorial.id}
                  onClick={() => {
                    setSelectedTutorial(tutorial.id);
                    setViewMode('display');
                    onItemSelect?.(tutorial.id);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Content Panel with Auto Vertical Scroll */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        {renderRightPanel()}
      </div>

    </div>
  );
}