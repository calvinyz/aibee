'use client';

import { useState, useEffect } from 'react';
import { Search, GraduationCap } from 'lucide-react';
import { useTeacherClasses } from '@/lib/hooks/useLearn';
import LoadingSpinner from '../ui/LoadingSpinner';
import EmptyState from '../ui/EmptyState';
import ClassCreateForm from './ClassCreateForm';
import ClassDetailView from './ClassDetailView';

interface ClassesViewProps {
  editMode: 'view' | 'edit' | 'new';
  selectedItemId: string | null;
  onItemSelect: (itemId: string | null) => void;
  onSave: () => void;
  onCancel: () => void;
  saveRequested: boolean;
  onSaveComplete: () => void;
  deleteRequested: boolean;
  onDeleteComplete: () => void;
  onActiveTabChange?: (tab: string) => void;
}

export default function ClassesView({
  editMode,
  selectedItemId,
  onItemSelect,
  onSave,
  onCancel,
  saveRequested,
  onSaveComplete,
  deleteRequested,
  onDeleteComplete,
  onActiveTabChange
}: ClassesViewProps) {
  const { classes, loading, error, refetch } = useTeacherClasses();
  const [selectedClass, setSelectedClass] = useState<string | null>(selectedItemId);
  const [searchQuery, setSearchQuery] = useState("");

  // Update selected class when selectedItemId changes
  useEffect(() => {
    setSelectedClass(selectedItemId);
  }, [selectedItemId]);

  const handleClassSelect = (classId: string | null) => {
    setSelectedClass(classId);
    onItemSelect(classId);
  };

  const handleSaveComplete = async (createdClassId?: string) => {
    // Refresh the classes list after successful save
    await refetch();

    // If a new class was created, select it
    if (createdClassId) {
      setSelectedClass(createdClassId);
      onItemSelect(createdClassId);
    }

    // Call the parent's onSaveComplete
    onSaveComplete();
  };

  const handleDeleteComplete = async () => {
    // Refresh the classes list after successful delete
    await refetch();
    // Call the parent's onDeleteComplete
    onDeleteComplete();
  };

  // Filter classes based on search query
  const filteredClasses = classes.filter(cls => {
    const matchesSearch = !searchQuery ||
      cls.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (cls.description && cls.description.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesSearch;
  });

  if (loading) {
    return <LoadingSpinner message="Loading teacher classes..." />;
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-red-600">
          Error loading classes: {error}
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
              placeholder="Search classes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Classes List */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredClasses.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm">
                {searchQuery
                  ? 'No classes match your search'
                  : 'No classes created yet'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredClasses.map((cls) => (
                <button
                  key={cls.id}
                  onClick={() => handleClassSelect(cls.id)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    selectedClass === cls.id
                      ? 'bg-blue-50 border-blue-200 border'
                      : 'hover:bg-gray-50 border border-transparent'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <GraduationCap className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-medium ${selectedClass === cls.id ? 'text-blue-900' : 'text-gray-900'}`}>
                        {cls.title}
                      </h3>
                      <p className={`text-sm mt-1 ${selectedClass === cls.id ? 'text-blue-600' : 'text-gray-600'}`}>
                        Code: {cls.classCode}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-500">
                          {cls.memberCount || 0} students • {cls.tutorialCount || 0} tutorials
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Content Panel */}
      <div className="flex-1 overflow-y-auto">
        {editMode === 'new' ? (
          <ClassCreateForm
            onSave={onSave}
            onCancel={onCancel}
            saveRequested={saveRequested}
            onSaveComplete={handleSaveComplete}
          />
        ) : selectedClass ? (
          <ClassDetailView
            classId={selectedClass}
            editMode={editMode}
            onSave={onSave}
            onCancel={onCancel}
            saveRequested={saveRequested}
            onSaveComplete={handleSaveComplete}
            deleteRequested={deleteRequested}
            onDeleteComplete={handleDeleteComplete}
            onActiveTabChange={onActiveTabChange}
          />
        ) : (
          <EmptyState
            title="Select a class"
            message="Choose a class from the list to manage it or create a new class"
          />
        )}
      </div>
    </div>
  );
}

