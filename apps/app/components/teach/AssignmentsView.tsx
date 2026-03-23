"use client";

import { useEffect, useState } from "react";
import { Search, Folder, ClipboardList, Calendar, Globe, Lock } from "lucide-react";
import { UserAssignment } from '@/lib/db/schema';
import DataForm from '@/components/forms/generic/DataForm';
import { assignmentFormConfig } from '@/components/forms/configs/assignmentFormConfig';

interface AssignmentsViewProps {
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

export default function AssignmentsView({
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
}: AssignmentsViewProps) {
  const [selectedAssignment, setSelectedAssignment] = useState<string | null>(initialSelectedId || selectedItemId || null);
  const [assignments, setAssignments] = useState<UserAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentFormData, setCurrentFormData] = useState<Partial<UserAssignment>>({});
  const [isFormValid, setIsFormValid] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Update selected assignment when initialSelectedId or selectedItemId changes
  useEffect(() => {
    const newSelectedId = selectedItemId || initialSelectedId || null;
    if (newSelectedId !== selectedAssignment) {
      setSelectedAssignment(newSelectedId);
    }
  }, [initialSelectedId, selectedItemId, selectedAssignment]);

  // Form data change handler
  const handleFormDataChange = (data: Partial<UserAssignment>, isValid: boolean) => {
    setCurrentFormData(data);
    setIsFormValid(isValid);
  };

  // Save handler called by parent teach page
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
      const url = editMode === 'new' ? '/api/assignments' : `/api/assignments/${selectedAssignment}`;
      const method = editMode === 'new' ? 'POST' : 'PUT';

      console.log('Saving assignment:', { url, method, data: currentFormData });

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(currentFormData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to save assignment: ${response.status} ${errorText}`);
      }

      const savedAssignment = await response.json();
      console.log('Assignment saved successfully:', savedAssignment);

      // Refresh assignments list
      const assignmentsResponse = await fetch('/api/assignments');
      if (assignmentsResponse.ok) {
        const assignmentsData = await assignmentsResponse.json();
        setAssignments(assignmentsData.assignments);

        // Update selected assignment to the saved one
        if (editMode === 'new' && savedAssignment.assignment) {
          setSelectedAssignment(savedAssignment.assignment.id);
        }
      }

    } catch (error) {
      console.error('Error saving assignment:', error);
      throw error;
    }
  };

  // Delete handler called by parent teach page
  const performDelete = async () => {
    if (!selectedAssignment) {
      console.error('No assignment selected for deletion');
      return;
    }

    try {
      const url = `/api/assignments/${selectedAssignment}`;

      console.log('Deleting assignment:', { url, assignmentId: selectedAssignment });

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to delete assignment: ${response.status} ${errorText}`);
      }

      console.log('Assignment deleted successfully');

      // Refresh assignments list
      const assignmentsResponse = await fetch('/api/assignments');
      if (assignmentsResponse.ok) {
        const assignmentsData = await assignmentsResponse.json();
        setAssignments(assignmentsData.assignments);
      }

    } catch (error) {
      console.error('Error deleting assignment:', error);
      throw error;
    }
  };

  // Handle save request from parent
  useEffect(() => {
    if (saveRequested && (editMode === 'new' || editMode === 'edit')) {
      performSave()
        .then(() => {
          onSaveComplete?.(); // Notify parent that save completed
        })
        .catch((error) => {
          console.error('Save operation failed:', error);
          onSaveComplete?.(); // Still notify parent even if failed
        });
    }
  }, [saveRequested, editMode, currentFormData, isFormValid]);

  // Handle delete request from parent
  useEffect(() => {
    if (deleteRequested && selectedAssignment) {
      performDelete()
        .then(() => {
          onDeleteComplete?.(); // Notify parent that delete completed
        })
        .catch((error) => {
          console.error('Delete operation failed:', error);
          onDeleteComplete?.(); // Still notify parent even if failed
        });
    }
  }, [deleteRequested, selectedAssignment]);

  const handleItemSelect = (assignmentId: string) => {
    setSelectedAssignment(assignmentId);
    onItemSelect?.(assignmentId);
  };

  const getSelectedAssignment = (): UserAssignment | undefined => {
    return assignments.find(a => a.id === selectedAssignment);
  };

  // Fetch user's assignments
  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/assignments');
        if (!response.ok) {
          throw new Error('Failed to fetch assignments');
        }
        const data = await response.json();
        setAssignments(data.assignments);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchAssignments();
  }, []);

  // Filter assignments based on search query
  const filteredAssignments = assignments.filter(assignment => {
    const matchesSearch = !searchQuery ||
      assignment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (assignment.description && assignment.description.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesSearch;
  });

  const getResponseTypeIcon = (type: string) => {
    switch (type) {
      case 'project': return <Folder className="w-4 h-4" />;
      case 'text': return <ClipboardList className="w-4 h-4" />;
      default: return <ClipboardList className="w-4 h-4" />;
    }
  };

  const AssignmentListItem = ({
    assignment,
    isSelected,
    onClick
  }: {
    assignment: UserAssignment;
    isSelected: boolean;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      className={`w-full text-left p-3 rounded-lg transition-colors ${
        isSelected
          ? 'bg-orange-50 border-orange-200 border'
          : 'hover:bg-gray-50 border border-transparent'
      }`}
    >
      <div className="flex items-start space-x-3">
        <span className="text-gray-500 flex-shrink-0 mt-0.5">{getResponseTypeIcon(assignment.responseType)}</span>
        <div className="flex-1">
          <h3 className={`font-medium ${isSelected ? 'text-orange-900' : 'text-gray-900'}`}>
            {assignment.title}
          </h3>
          {assignment.description && (
            <p className={`text-sm mt-1 line-clamp-2 ${isSelected ? 'text-orange-600' : 'text-gray-600'}`}>
              {assignment.description.length > 100
                ? `${assignment.description.substring(0, 100)}...`
                : assignment.description
              }
            </p>
          )}
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-500">
                {new Date(assignment.updatedAt).toLocaleDateString()}
              </span>
              {assignment.dueDate && (
                <span className="text-xs text-orange-600">
                  Due: {new Date(assignment.dueDate).toLocaleDateString()}
                </span>
              )}
            </div>
            <span className={`text-xs px-2 py-1 rounded-full ${
              assignment.isPublic
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}>
              {assignment.isPublic ? <span className="flex items-center gap-1"><Globe className="w-3 h-3" />Public</span> : <span className="flex items-center gap-1"><Lock className="w-3 h-3" />Private</span>}
            </span>
          </div>
        </div>
      </div>
    </button>
  );

  const renderRightPanel = () => {
    if (editMode === 'new') {
      return (
        <DataForm
          mode="create"
          config={assignmentFormConfig}
          onDataChange={handleFormDataChange}
        />
      );
    } else if (editMode === 'edit' && selectedAssignment) {
      const assignment = getSelectedAssignment();
      if (!assignment) {
        return <EmptyState />;
      }
      return (
        <DataForm
          mode="edit"
          config={assignmentFormConfig}
          data={assignment}
          onDataChange={handleFormDataChange}
        />
      );
    } else if (selectedAssignment) {
      const assignment = getSelectedAssignment();
      if (!assignment) {
        return <EmptyState />;
      }
      return (
        <div className="bg-white h-full">
          <div className="p-6">
            {/* Title */}
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {assignment.title}
            </h1>

            {/* Description */}
            {assignment.description && (
              <p className="text-gray-600 text-lg leading-relaxed mb-6">
                {assignment.description}
              </p>
            )}

            {/* Instructions */}
            {assignment.instructions && (
              <div className="mb-6">
                <div className="bg-gray-50 rounded-lg p-4 text-gray-900 whitespace-pre-wrap">
                  {assignment.instructions}
                </div>
              </div>
            )}

            {/* Assignment metadata */}
            <div className="flex items-center space-x-4">
              {/* Response type */}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                {getResponseTypeIcon(assignment.responseType)} {assignment.responseType === 'text' ? 'Text Submission' : 'Project Submission'}
              </span>

              {/* Due date */}
              {assignment.dueDate && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-orange-100 text-orange-800">
                  <Calendar className="w-3.5 h-3.5" /> Due: {new Date(assignment.dueDate).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>
      );
    }
    return <EmptyState />;
  };

  const EmptyState = () => (
    <div className="p-6 h-full flex items-center justify-center">
      <div className="text-center">
        <ClipboardList className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Select an assignment</h3>
        <p className="text-gray-600">
          Choose an assignment from the list to view and edit, or create a new one
        </p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-gray-600">Loading assignments...</p>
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
              placeholder="Search assignments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Assignments List */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredAssignments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm">
                {searchQuery
                  ? 'No assignments match your search'
                  : 'No assignments yet'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAssignments.map((assignment) => (
                <AssignmentListItem
                  key={assignment.id}
                  assignment={assignment}
                  isSelected={selectedAssignment === assignment.id}
                  onClick={() => handleItemSelect(assignment.id)}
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