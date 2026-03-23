"use client";

import { useState, useEffect } from "react";
import { X, Save, AlertCircle } from "lucide-react";
import UnifiedAttachmentSearch, { type SearchResult } from "./AttachmentComponents/UnifiedAttachmentSearch";
import AttachmentSequenceList from "./AttachmentComponents/AttachmentSequenceList";
import { type AttachmentItem } from "./AttachmentComponents/AttachmentItem";
import { type TutorialFormData } from "./TutorialCreateForm";

interface TutorialEditFormProps {
  tutorialId: string;
  onSave: (tutorialData: TutorialFormData) => Promise<void>;
  onCancel: () => void;
  onDataChange?: (data: TutorialFormData, isValid: boolean) => void;
  isLoading?: boolean;
}

export default function TutorialEditForm({
  tutorialId,
  onSave,
  onCancel,
  onDataChange,
  isLoading = false
}: TutorialEditFormProps) {
  const [formData, setFormData] = useState<TutorialFormData>({
    title: "",
    description: "",
    tags: [],
    isPublic: false,
    attachments: []
  });
  const [tagInput, setTagInput] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingTutorial, setIsLoadingTutorial] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load existing tutorial data
  useEffect(() => {
    const loadTutorial = async () => {
      try {
        setIsLoadingTutorial(true);
        const response = await fetch(`/api/tutorials/${tutorialId}?includeAttachments=true`);

        if (!response.ok) {
          throw new Error('Failed to load tutorial');
        }

        const data = await response.json();
        const tutorial = data.tutorial;

        setFormData({
          title: tutorial.title || "",
          description: tutorial.description || "",
          tags: tutorial.tags || [],
          isPublic: tutorial.isPublic || false,
          attachments: tutorial.attachments || []
        });
      } catch (error) {
        console.error('Error loading tutorial:', error);
        setLoadError(error instanceof Error ? error.message : 'Failed to load tutorial');
      } finally {
        setIsLoadingTutorial(false);
      }
    };

    if (tutorialId) {
      loadTutorial();
    }
  }, [tutorialId]);

  // Notify parent of form data changes
  useEffect(() => {
    const isValid = validateFormSilently();
    console.log('TutorialEditForm: Notifying parent of data change:', { formData, isValid });
    onDataChange?.(formData, isValid);
  }, [formData, onDataChange]);

  const validateFormSilently = (): boolean => {
    if (!formData.title.trim()) return false;
    if (!formData.description.trim()) return false;
    if (formData.attachments.length === 0) return false;
    return true;
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    }

    if (formData.attachments.length === 0) {
      newErrors.attachments = "Tutorial must have at least 1 attachment";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddAttachment = (searchResult: SearchResult) => {
    const newAttachment: AttachmentItem = {
      id: searchResult.id,
      type: searchResult.type,
      title: searchResult.title,
      description: searchResult.description,
      displayOrder: formData.attachments.length,
      metadata: searchResult.metadata
    };

    setFormData(prev => ({
      ...prev,
      attachments: [...prev.attachments, newAttachment]
    }));

    // Clear attachment error if it exists
    if (errors.attachments) {
      setErrors(prev => ({ ...prev, attachments: "" }));
    }
  };

  const handleReorderAttachments = (newAttachments: AttachmentItem[]) => {
    setFormData(prev => ({
      ...prev,
      attachments: newAttachments
    }));
  };

  const handleRemoveAttachment = (index: number) => {
    const newAttachments = formData.attachments.filter((_, i) => i !== index);
    // Update display orders
    const updatedAttachments = newAttachments.map((item, i) => ({
      ...item,
      displayOrder: i
    }));

    setFormData(prev => ({
      ...prev,
      attachments: updatedAttachments
    }));
  };

  const handleClearAllAttachments = () => {
    setFormData(prev => ({
      ...prev,
      attachments: []
    }));
  };

  const handleAddTag = () => {
    const tag = tagInput.trim();
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tag]
      }));
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSaving(true);
    try {
      await onSave(formData);
    } catch (error) {
      console.error('Error updating tutorial:', error);
      setErrors(prev => ({
        ...prev,
        submit: error instanceof Error ? error.message : 'Failed to update tutorial'
      }));
    } finally {
      setIsSaving(false);
    }
  };

  // Loading state
  if (isLoadingTutorial) {
    return (
      <div className="bg-white">
        <div className="p-6">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Loading tutorial...</span>
          </div>
        </div>
      </div>
    );
  }

  // Load error state
  if (loadError) {
    return (
      <div className="bg-white">
        <div className="p-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
              <p className="text-red-600">Error loading tutorial: {loadError}</p>
            </div>
            <button
              onClick={onCancel}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedItemIds = formData.attachments.map(item => item.id);

  return (
    <div className="bg-white">
      <div className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Edit Tutorial</h2>
            <p className="text-gray-600 mt-1">
              Update your tutorial content and structure.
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
                Tutorial Title *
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
                placeholder="e.g., Machine Learning Fundamentals"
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
                placeholder="Describe what students will learn in this tutorial..."
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {errors.description}
                </p>
              )}
            </div>

            {/* Tags */}
            <div>
              <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-1">
                Tags (Optional)
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Add tags (press Enter)"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  Add
                </button>
              </div>
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="ml-1 text-blue-600 hover:text-blue-800"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Public Setting */}
            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.isPublic}
                  onChange={(e) => setFormData(prev => ({ ...prev, isPublic: e.target.checked }))}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">
                  Make this tutorial public (others can view and import it)
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Content Attachments */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Tutorial Content</h3>

          {/* Search */}
          <UnifiedAttachmentSearch
            onSelectItem={handleAddAttachment}
            selectedItems={selectedItemIds}
          />

          {/* Attachment List */}
          <div className="mt-6">
            <AttachmentSequenceList
              attachments={formData.attachments}
              onReorder={handleReorderAttachments}
              onRemove={handleRemoveAttachment}
              onClearAll={handleClearAllAttachments}
            />
          </div>

          {errors.attachments && (
            <p className="mt-4 text-sm text-red-600 flex items-center">
              <AlertCircle className="w-4 h-4 mr-1" />
              {errors.attachments}
            </p>
          )}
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

      </form>
      </div>
    </div>
  );
}