"use client";

import { useState, useEffect, useRef } from "react";
import { X, AlertCircle, Search, ChevronUp, ChevronDown, GripVertical, Trash2, GraduationCap } from "lucide-react";

interface Tutorial {
  id: string;
  title: string;
  description: string;
  tags: string[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TutorialAttachment {
  id: string;
  title: string;
  description: string;
  displayOrder: number;
}

interface ClassFormData {
  title: string;
  description: string;
  classCode: string;
  tutorials: TutorialAttachment[];
}

interface ClassCreateFormProps {
  onSave: () => void;
  onCancel: () => void;
  saveRequested: boolean;
  onSaveComplete: (createdClassId?: string) => void;
}

// Generate random 8-character alphanumeric code
function generateClassCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export default function ClassCreateForm({
  onSave,
  onCancel,
  saveRequested,
  onSaveComplete
}: ClassCreateFormProps) {
  const [formData, setFormData] = useState<ClassFormData>({
    title: "",
    description: "",
    classCode: generateClassCode(),
    tutorials: []
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [availableTutorials, setAvailableTutorials] = useState<Tutorial[]>([]);
  const [tutorialSearchTerm, setTutorialSearchTerm] = useState("");
  const [loadingTutorials, setLoadingTutorials] = useState(false);
  const [showTutorialDropdown, setShowTutorialDropdown] = useState(false);
  const [draggedTutorialIndex, setDraggedTutorialIndex] = useState<number | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Load available tutorials
  useEffect(() => {
    const loadTutorials = async () => {
      try {
        setLoadingTutorials(true);
        // First try to fetch user's tutorials including public ones
        let response = await fetch('/api/tutorials?type=user');
        if (response.ok) {
          const data = await response.json();
          console.log('Loaded user tutorials:', data.tutorials?.length || 0, 'tutorials');

          // If no tutorials found, fallback to public tutorials only
          if (!data.tutorials || data.tutorials.length === 0) {
            console.log('No user tutorials found, trying public tutorials...');
            response = await fetch('/api/tutorials?type=public&limit=100');
            if (response.ok) {
              const publicData = await response.json();
              console.log('Loaded public tutorials:', publicData.tutorials?.length || 0, 'tutorials');
              setAvailableTutorials(publicData.tutorials || []);
            } else {
              setAvailableTutorials([]);
            }
          } else {
            setAvailableTutorials(data.tutorials || []);
          }
        } else {
          console.error('Failed to fetch tutorials:', response.status);
          setAvailableTutorials([]);
        }
      } catch (error) {
        console.error('Error loading tutorials:', error);
        setAvailableTutorials([]);
      } finally {
        setLoadingTutorials(false);
      }
    };

    loadTutorials();
  }, []);

  // Debounced tutorial search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (tutorialSearchTerm.trim()) {
        setShowTutorialDropdown(true);
      } else {
        setShowTutorialDropdown(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [tutorialSearchTerm]);

  // Click outside handler to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowTutorialDropdown(false);
      }
    };

    if (showTutorialDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showTutorialDropdown]);

  // Handle save request from parent
  useEffect(() => {
    if (saveRequested && !isSaving) {
      handleSubmit();
    }
  }, [saveRequested, isSaving]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/classes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to create class');
      }

      const data = await response.json();
      // Pass the created class ID to the parent
      onSaveComplete(data.class?.id);
    } catch (error) {
      console.error('Error creating class:', error);
      setErrors(prev => ({
        ...prev,
        submit: error instanceof Error ? error.message : 'Failed to create class'
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTutorial = (tutorial: Tutorial) => {
    const newTutorial: TutorialAttachment = {
      id: tutorial.id,
      title: tutorial.title,
      description: tutorial.description,
      displayOrder: formData.tutorials.length,
    };

    setFormData(prev => ({
      ...prev,
      tutorials: [...prev.tutorials, newTutorial]
    }));

    // Clear search and hide dropdown
    setTutorialSearchTerm("");
    setShowTutorialDropdown(false);
  };

  const handleRemoveTutorial = (index: number) => {
    const newTutorials = formData.tutorials.filter((_, i) => i !== index);
    // Update display orders
    const updatedTutorials = newTutorials.map((item, i) => ({
      ...item,
      displayOrder: i
    }));

    setFormData(prev => ({
      ...prev,
      tutorials: updatedTutorials
    }));
  };

  const handleReorderTutorials = (fromIndex: number, toIndex: number) => {
    const newTutorials = [...formData.tutorials];
    const [removed] = newTutorials.splice(fromIndex, 1);
    newTutorials.splice(toIndex, 0, removed);

    // Update display orders
    const updatedTutorials = newTutorials.map((item, i) => ({
      ...item,
      displayOrder: i
    }));

    setFormData(prev => ({
      ...prev,
      tutorials: updatedTutorials
    }));
  };

  // Drag and drop handlers for tutorials
  const handleTutorialDragStart = (index: number) => {
    setDraggedTutorialIndex(index);
  };

  const handleTutorialDragEnd = () => {
    setDraggedTutorialIndex(null);
  };

  const handleTutorialDragOver = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();

    if (draggedTutorialIndex !== null && draggedTutorialIndex !== targetIndex) {
      handleReorderTutorials(draggedTutorialIndex, targetIndex);
      setDraggedTutorialIndex(targetIndex);
    }
  };

  const handleMoveTutorialUp = (index: number) => {
    if (index > 0) {
      handleReorderTutorials(index, index - 1);
    }
  };

  const handleMoveTutorialDown = (index: number) => {
    if (index < formData.tutorials.length - 1) {
      handleReorderTutorials(index, index + 1);
    }
  };

  const handleClearAllTutorials = () => {
    setFormData(prev => ({
      ...prev,
      tutorials: []
    }));
  };

  const filteredTutorials = availableTutorials.filter(tutorial => {
    const isAlreadyAttached = formData.tutorials.some(attached => attached.id === tutorial.id);
    const matchesSearch = tutorialSearchTerm === "" ||
      tutorial.title.toLowerCase().includes(tutorialSearchTerm.toLowerCase()) ||
      tutorial.description.toLowerCase().includes(tutorialSearchTerm.toLowerCase());

    return !isAlreadyAttached && matchesSearch;
  });

  // Debug logging for search functionality (can be removed in production)
  if (process.env.NODE_ENV === 'development') {
    console.log('Search term:', tutorialSearchTerm);
    console.log('Available tutorials:', availableTutorials.length);
    console.log('Already attached:', formData.tutorials.length);
    console.log('Filtered tutorials:', filteredTutorials.length);
  }

  return (
    <div className="bg-white h-full">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Create New Class</h2>
            <p className="text-gray-600 mt-1">
              Create a new class to organize students and tutorials.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Basic Information */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h3>

          <div className="space-y-4">
            {/* Title */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                Class Title *
              </label>
              <input
                type="text"
                id="title"
                value={formData.title}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, title: e.target.value }));
                  if (errors.title) setErrors(prev => ({ ...prev, title: "" }));
                }}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.title ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="e.g., Introduction to Machine Learning - Fall 2024"
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {errors.title}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description *
              </label>
              <textarea
                id="description"
                rows={3}
                value={formData.description}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, description: e.target.value }));
                  if (errors.description) setErrors(prev => ({ ...prev, description: "" }));
                }}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.description ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Describe what this class covers..."
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {errors.description}
                </p>
              )}
            </div>

            {/* Class Code (Auto-generated, read-only) */}
            <div>
              <label htmlFor="classCode" className="block text-sm font-medium text-gray-700 mb-1">
                Class Code (Auto-generated)
              </label>
              <input
                type="text"
                id="classCode"
                value={formData.classCode}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                placeholder="Auto-generated class code"
              />
              <p className="mt-1 text-sm text-gray-500">
                Students will use this code to join your class
              </p>
            </div>
          </div>
        </div>

        {/* Tutorials */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Class Tutorials</h3>

          {/* Tutorial Search */}
          <div ref={searchRef} className="relative mb-6">
            <div className="flex items-center space-x-2 mb-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search tutorials to add..."
                  value={tutorialSearchTerm}
                  onChange={(e) => setTutorialSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {loadingTutorials && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
                  </div>
                )}
              </div>
            </div>

            {/* Search Results Dropdown */}
            {showTutorialDropdown && (
              <div className="absolute top-full left-0 right-0 z-50 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                {filteredTutorials.length === 0 ? (
                  <div className="p-4 text-gray-500 text-center">
                    {loadingTutorials ? 'Searching...' : 'No tutorials found'}
                  </div>
                ) : (
                  <div className="p-2">
                    {filteredTutorials.map((tutorial) => {
                      const isSelected = formData.tutorials.some(t => t.id === tutorial.id);
                      return (
                        <button
                          key={tutorial.id}
                          onClick={() => handleAddTutorial(tutorial)}
                          disabled={isSelected}
                          className={`w-full text-left p-3 rounded-lg transition-colors ${
                            isSelected
                              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                              : 'hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-start space-x-3">
                            <GraduationCap className="w-5 h-5 text-gray-400 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium truncate">
                                {tutorial.title}
                                {isSelected && <span className="ml-2 text-xs">(Already selected)</span>}
                              </h4>
                              <p className="text-sm text-gray-600 truncate">
                                Tutorial
                              </p>
                              {tutorial.description && (
                                <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                  {tutorial.description}
                                </p>
                              )}
                            </div>
                            <div className="text-xs text-gray-400">
                              {new Date(tutorial.updatedAt).toLocaleDateString()}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Selected Tutorials List */}
          <div>
            {formData.tutorials.length === 0 ? (
              <div className="text-center py-12">
                <GraduationCap className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No tutorials selected
                </h3>
                <p className="text-gray-600 mb-4">
                  Search and add tutorials above to build your class curriculum.
                </p>
                <div className="text-sm text-gray-500">
                  Tutorials provide structured learning experiences for your students
                </div>
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Class Tutorials ({formData.tutorials.length})
                  </h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={handleClearAllTutorials}
                      className="px-3 py-1 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center space-x-1"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Clear All</span>
                    </button>
                  </div>
                </div>

                {/* Tutorial List */}
                <div className="space-y-3">
                  {formData.tutorials.map((tutorial, index) => (
                    <div
                      key={tutorial.id}
                      draggable
                      onDragStart={() => handleTutorialDragStart(index)}
                      onDragEnd={handleTutorialDragEnd}
                      onDragOver={(e) => handleTutorialDragOver(e, index)}
                      className={`
                        relative border rounded-lg transition-all duration-200
                        bg-blue-50 border-blue-200
                        ${draggedTutorialIndex === index ? 'shadow-lg rotate-2 scale-105' : 'hover:shadow-sm'}
                      `}
                    >
                      <div className="flex items-center p-3 space-x-3">
                        {/* Drag Handle */}
                        <div className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600">
                          <GripVertical className="w-4 h-4" />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start space-x-2">
                            <GraduationCap className="w-5 h-5 text-gray-400 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-gray-900 truncate">
                                {tutorial.title}
                              </h4>
                              <p className="text-sm text-gray-600">
                                Tutorial
                              </p>
                              {tutorial.description && (
                                <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                  {tutorial.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Reorder Controls */}
                        <div className="flex flex-col space-y-1">
                          <button
                            onClick={() => handleMoveTutorialUp(index)}
                            disabled={index === 0}
                            className={`
                              p-1 rounded transition-colors
                              ${index === 0
                                ? 'text-gray-300 cursor-not-allowed'
                                : 'text-gray-600 hover:text-gray-900 hover:bg-white'
                              }
                            `}
                            title="Move up"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleMoveTutorialDown(index)}
                            disabled={index === formData.tutorials.length - 1}
                            className={`
                              p-1 rounded transition-colors
                              ${index === formData.tutorials.length - 1
                                ? 'text-gray-300 cursor-not-allowed'
                                : 'text-gray-600 hover:text-gray-900 hover:bg-white'
                              }
                            `}
                            title="Move down"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Remove Button */}
                        <button
                          onClick={() => handleRemoveTutorial(index)}
                          className="p-1 text-red-400 hover:text-red-600 hover:bg-white rounded transition-colors"
                          title="Remove"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Order Indicator */}
                      <div className="absolute -top-2 -left-2 bg-white border border-gray-300 rounded-full w-6 h-6 flex items-center justify-center text-xs font-semibold text-gray-600">
                        {index + 1}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">
                    <strong>Class Flow:</strong> Tutorials will be presented to students in this exact order.
                    Use drag handles (⋮⋮) or arrow buttons (↑↓) to reorder tutorials.
                  </p>
                  <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><GraduationCap className="w-3.5 h-3.5" />{formData.tutorials.length} Tutorials</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Submit Error */}
        {errors.submit && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-600 flex items-center">
              <AlertCircle className="w-4 h-4 mr-1" />
              {errors.submit}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}