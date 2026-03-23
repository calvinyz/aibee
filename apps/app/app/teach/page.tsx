"use client";

import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { GraduationCap, BookOpen, Folder, Library, ClipboardList } from "lucide-react";
import ClassesView from "@/components/teach/ClassesView";
import ProjectsView from "@/components/teach/ProjectsView";
import MaterialsView from "@/components/teach/MaterialsView";
import AssignmentsView from "@/components/teach/AssignmentsView";
import TutorialsView from "@/components/teach/TutorialsView";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

function TeachPageContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<'classes' | 'tutorials' | 'projects' | 'materials' | 'assignments'>('classes');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState<'view' | 'edit' | 'new'>('view');
  const [saveRequested, setSaveRequested] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteRequested, setDeleteRequested] = useState(false);
  const [classActiveTab, setClassActiveTab] = useState<string>('content');

  // Handle URL parameters for tab and item selection
  useEffect(() => {
    const tab = searchParams.get('tab') as 'classes' | 'tutorials' | 'projects' | 'materials' | 'assignments';
    const project = searchParams.get('project');
    const material = searchParams.get('material');
    const assignment = searchParams.get('assignment');
    const tutorial = searchParams.get('tutorial');

    // Set tab based on URL parameter or infer from item type
    if (project) {
      setActiveTab('projects');
      setSelectedItemId(project);
    } else if (material) {
      setActiveTab('materials');
      setSelectedItemId(material);
    } else if (assignment) {
      setActiveTab('assignments');
      setSelectedItemId(assignment);
    } else if (tutorial) {
      setActiveTab('tutorials');
      setSelectedItemId(tutorial);
    } else if (tab && ['classes', 'tutorials', 'projects', 'materials', 'assignments'].includes(tab)) {
      setActiveTab(tab);
      setSelectedItemId(null);
    }
  }, [searchParams]);

  // Update URL when tab changes
  const handleTabChange = (newTab: 'classes' | 'projects' | 'materials' | 'assignments' | 'tutorials') => {
    setActiveTab(newTab);
    setSelectedItemId(null);
    setEditMode('view'); // Reset to view mode when changing tabs

    // Update URL without the specific item parameters
    const newSearchParams = new URLSearchParams();
    newSearchParams.set('tab', newTab);
    router.push(`/teach?${newSearchParams.toString()}`, { scroll: false });
  };

  // Action button handlers
  const handleNew = () => {
    setSelectedItemId(null);
    setEditMode('new');
  };

  const handleImportTutorial = () => {
    // Redirect to tutorials page for importing
    router.push('/tutorials');
  };

  const handleEdit = () => {
    if (selectedItemId) {
      setEditMode('edit');
    }
  };

  const handleSave = () => {
    // Trigger save in the active view component
    setSaveRequested(true);
  };

  const handleSaveComplete = () => {
    // Called when save operation is complete
    setSaveRequested(false);
    setEditMode('view');
  };

  const handleCancel = () => {
    setEditMode('view');
    setSaveRequested(false);
    // Reset any unsaved changes (handled by individual components)
  };

  const handleDelete = () => {
    // Show confirmation dialog
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = () => {
    // Trigger delete in the active view component
    setDeleteRequested(true);
    setShowDeleteDialog(false);
  };

  const handleDeleteCancel = () => {
    // Close dialog without deleting
    setShowDeleteDialog(false);
  };

  const handleDeleteComplete = () => {
    // Called when delete operation is complete
    setDeleteRequested(false);
    setSelectedItemId(null);
    setEditMode('view');
  };

  // Handle item selection from child components
  const handleItemSelect = (itemId: string | null) => {
    setSelectedItemId(itemId);
    setEditMode('view');
  };

  // Handle tab change from ClassDetailView
  const handleClassActiveTabChange = (tab: string) => {
    setClassActiveTab(tab);
  };

  // Reset classActiveTab when switching away from classes tab
  useEffect(() => {
    if (activeTab !== 'classes') {
      setClassActiveTab('content');
    }
  }, [activeTab]);

  // Authentication check
  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.push("/login");
    }
  }, [session, status, router]);

  // Loading state
  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  // Not authenticated
  if (!session) {
    return null;
  }

  const TabButton = ({
    tab,
    icon,
    label,
    isActive,
    onClick
  }: {
    tab: string;
    icon: React.ReactNode;
    label: string;
    isActive: boolean;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
        isActive
          ? 'text-blue-600 border-blue-600 bg-blue-50'
          : 'text-gray-600 border-transparent hover:text-gray-900 hover:border-gray-300'
      }`}
    >
      <span className="inline-flex items-center gap-2">{icon}{label}</span>
    </button>
  );

  const ActionButton = ({
    label,
    onClick,
    disabled,
    variant = 'default'
  }: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    variant?: 'default' | 'primary' | 'secondary' | 'danger';
  }) => {
    const getButtonClasses = () => {
      const baseClasses = 'px-4 py-2 text-sm font-medium rounded-md transition-colors';

      if (disabled) {
        return `${baseClasses} text-gray-400 bg-gray-100 cursor-not-allowed`;
      }

      switch (variant) {
        case 'primary':
          return `${baseClasses} text-white bg-blue-600 hover:bg-blue-700`;
        case 'secondary':
          return `${baseClasses} text-gray-600 bg-gray-200 hover:bg-gray-300`;
        case 'danger':
          return `${baseClasses} text-white bg-red-600 hover:bg-red-700`;
        default:
          return `${baseClasses} text-gray-700 bg-white border border-gray-300 hover:bg-gray-50`;
      }
    };

    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className={getButtonClasses()}
      >
        {label}
      </button>
    );
  };

  // Get the current tab's data type name for button labels
  const getDataTypeName = () => {
    switch (activeTab) {
      case 'classes': return 'Class';
      case 'tutorials': return 'Tutorial';
      case 'projects': return 'Project';
      case 'materials': return 'Material';
      case 'assignments': return 'Assignment';
      default: return 'Item';
    }
  };

  return (
    <div className="flex h-[calc(100vh-60px)] bg-gray-50">
      <div className="w-full flex flex-col">
        {/* Tab Header */}
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="flex justify-between items-center">
            {/* Tab Buttons */}
            <div className="flex space-x-0">
              <TabButton
                tab="classes"
                icon={<GraduationCap className="w-4 h-4" />}
                label="Classes"
                isActive={activeTab === 'classes'}
                onClick={() => handleTabChange('classes')}
              />
              <TabButton
                tab="tutorials"
                icon={<BookOpen className="w-4 h-4" />}
                label="Tutorials"
                isActive={activeTab === 'tutorials'}
                onClick={() => handleTabChange('tutorials')}
              />
              <TabButton
                tab="projects"
                icon={<Folder className="w-4 h-4" />}
                label="Projects"
                isActive={activeTab === 'projects'}
                onClick={() => handleTabChange('projects')}
              />
              <TabButton
                tab="materials"
                icon={<Library className="w-4 h-4" />}
                label="Materials"
                isActive={activeTab === 'materials'}
                onClick={() => handleTabChange('materials')}
              />
              <TabButton
                tab="assignments"
                icon={<ClipboardList className="w-4 h-4" />}
                label="Assignments"
                isActive={activeTab === 'assignments'}
                onClick={() => handleTabChange('assignments')}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-2 px-6 py-3">
              {/* Import Tutorial button - only show for tutorials tab */}
              {activeTab === 'tutorials' && (
                <ActionButton
                  label="Import Tutorial"
                  onClick={handleImportTutorial}
                  variant="default"
                />
              )}
              <ActionButton
                label={`New ${getDataTypeName()}`}
                onClick={handleNew}
                variant="primary"
              />
              <ActionButton
                label="Edit"
                onClick={handleEdit}
                disabled={!selectedItemId || editMode !== 'view' || (activeTab === 'classes' && classActiveTab !== 'content')}
              />
              <ActionButton
                label="Save"
                onClick={handleSave}
                disabled={editMode === 'view'}
                variant="primary"
              />
              <ActionButton
                label="Cancel"
                onClick={handleCancel}
                disabled={editMode === 'view'}
                variant="secondary"
              />

              {/* Delete button - with gap and only enabled when item selected and in view mode */}
              <div className="ml-4">
                <ActionButton
                  label={activeTab === 'classes' ? "Archive" : "Delete"}
                  onClick={handleDelete}
                  disabled={!selectedItemId || editMode !== 'view' || (activeTab === 'classes' && classActiveTab !== 'content')}
                  variant="danger"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'classes' && (
            <ClassesView
              editMode={editMode}
              selectedItemId={selectedItemId}
              onItemSelect={handleItemSelect}
              onSave={handleSave}
              onCancel={handleCancel}
              saveRequested={saveRequested}
              onSaveComplete={handleSaveComplete}
              deleteRequested={deleteRequested}
              onDeleteComplete={handleDeleteComplete}
              onActiveTabChange={handleClassActiveTabChange}
            />
          )}
          {activeTab === 'tutorials' && (
            <TutorialsView
              initialSelectedId={selectedItemId}
              editMode={editMode}
              selectedItemId={selectedItemId}
              onItemSelect={handleItemSelect}
              onSave={handleSave}
              onCancel={handleCancel}
              saveRequested={saveRequested}
              onSaveComplete={handleSaveComplete}
              deleteRequested={deleteRequested}
              onDeleteComplete={handleDeleteComplete}
            />
          )}
          {activeTab === 'projects' && (
            <ProjectsView
              initialSelectedId={selectedItemId}
              editMode={editMode}
              selectedItemId={selectedItemId}
              onItemSelect={handleItemSelect}
              onSave={handleSave}
              onCancel={handleCancel}
              saveRequested={saveRequested}
              onSaveComplete={handleSaveComplete}
              deleteRequested={deleteRequested}
              onDeleteComplete={handleDeleteComplete}
            />
          )}
          {activeTab === 'materials' && (
            <MaterialsView
              initialSelectedId={selectedItemId}
              editMode={editMode}
              selectedItemId={selectedItemId}
              onItemSelect={handleItemSelect}
              onSave={handleSave}
              onCancel={handleCancel}
              saveRequested={saveRequested}
              onSaveComplete={handleSaveComplete}
              deleteRequested={deleteRequested}
              onDeleteComplete={handleDeleteComplete}
            />
          )}
          {activeTab === 'assignments' && (
            <AssignmentsView
              initialSelectedId={selectedItemId}
              editMode={editMode}
              selectedItemId={selectedItemId}
              onItemSelect={handleItemSelect}
              onSave={handleSave}
              onCancel={handleCancel}
              saveRequested={saveRequested}
              onSaveComplete={handleSaveComplete}
              deleteRequested={deleteRequested}
              onDeleteComplete={handleDeleteComplete}
            />
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        title={`Delete ${getDataTypeName()}`}
        message={`Are you sure you want to delete this ${getDataTypeName().toLowerCase()}? This action cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
        variant="danger"
      />
    </div>
  );
}

export default function TeachPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    }>
      <TeachPageContent />
    </Suspense>
  );
}