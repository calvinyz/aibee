"use client";

import { useEffect, useState } from "react";
import { Search, Video, Image, Link, FileText, BookOpen, Globe, Lock } from "lucide-react";
import { UserMaterial } from '@/lib/db/schema';
import DataForm from '@/components/forms/generic/DataForm';
import { materialFormConfig } from '@/components/forms/configs/materialFormConfig';

interface MaterialsViewProps {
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

export default function MaterialsView({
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
}: MaterialsViewProps) {
  const [selectedMaterial, setSelectedMaterial] = useState<string | null>(initialSelectedId || selectedItemId || null);
  const [materials, setMaterials] = useState<UserMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentFormData, setCurrentFormData] = useState<Partial<UserMaterial>>({});
  const [isFormValid, setIsFormValid] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Update selected material when initialSelectedId or selectedItemId changes
  useEffect(() => {
    const newSelectedId = selectedItemId || initialSelectedId || null;
    if (newSelectedId !== selectedMaterial) {
      setSelectedMaterial(newSelectedId);
    }
  }, [initialSelectedId, selectedItemId, selectedMaterial]);

  // Form data change handler
  const handleFormDataChange = (data: Partial<UserMaterial>, isValid: boolean) => {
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
      const url = editMode === 'new' ? '/api/materials' : `/api/materials/${selectedMaterial}`;
      const method = editMode === 'new' ? 'POST' : 'PUT';

      console.log('Saving material:', { url, method, data: currentFormData });

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(currentFormData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to save material: ${response.status} ${errorText}`);
      }

      const savedMaterial = await response.json();
      console.log('Material saved successfully:', savedMaterial);

      // Refresh materials list
      const materialsResponse = await fetch('/api/materials');
      if (materialsResponse.ok) {
        const materialsData = await materialsResponse.json();
        setMaterials(materialsData.materials);

        // Update selected material to the saved one
        if (editMode === 'new' && savedMaterial.material) {
          setSelectedMaterial(savedMaterial.material.id);
        }
      }

    } catch (error) {
      console.error('Error saving material:', error);
      throw error;
    }
  };

  // Delete handler called by parent teach page
  const performDelete = async () => {
    if (!selectedMaterial) {
      console.error('No material selected for deletion');
      return;
    }

    try {
      const url = `/api/materials/${selectedMaterial}`;

      console.log('Deleting material:', { url, materialId: selectedMaterial });

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to delete material: ${response.status} ${errorText}`);
      }

      console.log('Material deleted successfully');

      // Refresh materials list
      const materialsResponse = await fetch('/api/materials');
      if (materialsResponse.ok) {
        const materialsData = await materialsResponse.json();
        setMaterials(materialsData.materials);
      }

    } catch (error) {
      console.error('Error deleting material:', error);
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
    if (deleteRequested && selectedMaterial) {
      performDelete()
        .then(() => {
          onDeleteComplete?.(); // Notify parent that delete completed
        })
        .catch((error) => {
          console.error('Delete operation failed:', error);
          onDeleteComplete?.(); // Still notify parent even if failed
        });
    }
  }, [deleteRequested, selectedMaterial]);

  const handleItemSelect = (materialId: string) => {
    setSelectedMaterial(materialId);
    onItemSelect?.(materialId);
  };

  const getSelectedMaterial = (): UserMaterial | undefined => {
    return materials.find(m => m.id === selectedMaterial);
  };

  const renderRightPanel = () => {
    if (editMode === 'new') {
      return (
        <DataForm
          mode="create"
          config={materialFormConfig}
          onDataChange={handleFormDataChange}
        />
      );
    } else if (editMode === 'edit' && selectedMaterial) {
      const material = getSelectedMaterial();
      if (!material) {
        return <EmptyState />;
      }
      return (
        <DataForm
          mode="edit"
          config={materialFormConfig}
          data={material}
          onDataChange={handleFormDataChange}
        />
      );
    } else if (selectedMaterial) {
      const material = getSelectedMaterial();
      if (!material) {
        return <EmptyState />;
      }
      return (
        <div className="bg-white h-full">
          <div className="p-6">
            {/* Title */}
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {material.title}
            </h1>

            {/* Description */}
            {material.description && (
              <p className="text-gray-600 text-lg leading-relaxed mb-6">
                {material.description}
              </p>
            )}

            {/* Material content based on type */}
            {material.type === 'web_link' && material.url && (
              <div className="mb-6">
                <a
                  href={material.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 underline break-all text-lg"
                >
                  {material.url}
                </a>
              </div>
            )}

            {material.type === 'document' && material.content && (
              <div className="mb-6">
                <div className="bg-gray-50 rounded-lg p-4 text-gray-900 whitespace-pre-wrap">
                  {material.content}
                </div>
              </div>
            )}

            {(material.type === 'video' || material.type === 'image') && material.url && (
              <div className="mb-6">
                <a
                  href={material.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 underline break-all text-lg"
                >
                  {material.url}
                </a>
              </div>
            )}

            {/* Type indicator */}
            <div className="flex items-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                {getTypeIcon(material.type)} {material.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return <EmptyState />;
  };

  // Fetch user's materials
  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/materials');
        if (!response.ok) {
          throw new Error('Failed to fetch materials');
        }
        const data = await response.json();
        setMaterials(data.materials);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchMaterials();
  }, []);

  // Filter materials based on search query
  const filteredMaterials = materials.filter(material => {
    const matchesSearch = !searchQuery ||
      material.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (material.description && material.description.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesSearch;
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'video': return <Video className="w-4 h-4" />;
      case 'image': return <Image className="w-4 h-4" />;
      case 'web_link': return <Link className="w-4 h-4" />;
      case 'document': return <FileText className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const MaterialListItem = ({
    material,
    isSelected,
    onClick
  }: {
    material: UserMaterial;
    isSelected: boolean;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      className={`w-full text-left p-3 rounded-lg transition-colors ${
        isSelected
          ? 'bg-green-50 border-green-200 border'
          : 'hover:bg-gray-50 border border-transparent'
      }`}
    >
      <div className="flex items-start space-x-3">
        <span className="text-gray-500 flex-shrink-0 mt-0.5">{getTypeIcon(material.type)}</span>
        <div className="flex-1">
          <h3 className={`font-medium ${isSelected ? 'text-green-900' : 'text-gray-900'}`}>
            {material.title}
          </h3>
          {material.description && (
            <p className={`text-sm mt-1 line-clamp-2 ${isSelected ? 'text-green-600' : 'text-gray-600'}`}>
              {material.description.length > 100
                ? `${material.description.substring(0, 100)}...`
                : material.description
              }
            </p>
          )}
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-gray-500">
              {new Date(material.updatedAt).toLocaleDateString()}
            </span>
            <span className={`text-xs px-2 py-1 rounded-full ${
              material.isPublic
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}>
              {material.isPublic ? <span className="flex items-center gap-1"><Globe className="w-3 h-3" />Public</span> : <span className="flex items-center gap-1"><Lock className="w-3 h-3" />Private</span>}
            </span>
          </div>
        </div>
      </div>
    </button>
  );

  const EmptyState = () => (
    <div className="p-6 h-full flex items-center justify-center">
      <div className="text-center">
        <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a material</h3>
        <p className="text-gray-600">
          Choose a material from the list to view and edit, or create a new one
        </p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-gray-600">Loading materials...</p>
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
              placeholder="Search materials..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Materials List */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredMaterials.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm">
                {searchQuery
                  ? 'No materials match your search'
                  : 'No materials yet'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMaterials.map((material) => (
                <MaterialListItem
                  key={material.id}
                  material={material}
                  isSelected={selectedMaterial === material.id}
                  onClick={() => handleItemSelect(material.id)}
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