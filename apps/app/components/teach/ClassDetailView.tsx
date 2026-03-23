"use client";

import { useState, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";

interface ClassData {
  id: string;
  title: string;
  description: string;
  classCode: string;
  createdAt: string;
  tutorials: Tutorial[];
  announcements: Announcement[];
  submissions: Submission[];
  members: ClassMember[];
}

interface Tutorial {
  id: string;
  title: string;
  description: string;
  displayOrder: number;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  createdBy: string;
}

interface Submission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  userId: string;
  userName: string;
  answer: string;
  content: string;
  isSubmitted: boolean;
  submittedAt: string | null;
  grade?: {
    grade: string;
    comment: string;
    gradedBy: string;
    gradedAt: string;
  };
}

interface ClassMember {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: 'teacher' | 'student';
  joinedAt: string;
}

interface ClassDetailViewProps {
  classId: string;
  editMode: 'view' | 'edit' | 'new';
  onSave: () => void;
  onCancel: () => void;
  saveRequested: boolean;
  onSaveComplete: () => void;
  deleteRequested: boolean;
  onDeleteComplete: () => void;
  onActiveTabChange?: (tab: TabType) => void;
}

type TabType = 'content' | 'announcements' | 'submissions' | 'people';

export default function ClassDetailView({
  classId,
  editMode,
  onSave,
  onCancel,
  saveRequested,
  onSaveComplete,
  deleteRequested,
  onDeleteComplete,
  onActiveTabChange
}: ClassDetailViewProps) {
  const router = useRouter();
  const [classData, setClassData] = useState<ClassData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('content');
  const [currentEditTab, setCurrentEditTab] = useState<TabType | null>(null);

  // Load class data
  useEffect(() => {
    const loadClassData = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/classes/${classId}`);

        if (!response.ok) {
          throw new Error('Failed to load class data');
        }

        const data = await response.json();

        // Transform the API response to match our interface
        const transformedClassData: ClassData = {
          id: data.class.id,
          title: data.class.title,
          description: data.class.description,
          classCode: data.class.classCode,
          createdAt: data.class.createdAt,
          tutorials: data.tutorials || [],
          announcements: data.posts?.map((post: any) => ({
            id: post.id,
            title: post.title,
            content: post.content,
            createdAt: post.createdAt,
            createdBy: post.createdBy,
          })) || [],
          submissions: data.submissions?.map((sub: any) => ({
            id: sub.id,
            assignmentId: sub.assignmentId,
            assignmentTitle: sub.assignment?.title || 'Unknown Assignment',
            userId: sub.userId,
            userName: sub.user?.name || 'Unknown User',
            answer: sub.answer,
            content: sub.content,
            isSubmitted: sub.isSubmitted,
            submittedAt: sub.submittedAt,
            grade: sub.grade,
          })) || [],
          members: data.members?.map((member: any) => ({
            id: member.id,
            userId: member.userId,
            userName: member.user?.name || 'Unknown User',
            userEmail: member.user?.email || 'Unknown Email',
            role: member.role,
            joinedAt: member.joinedAt,
          })) || [],
        };

        setClassData(transformedClassData);
      } catch (error) {
        console.error('Error loading class:', error);
        setError(error instanceof Error ? error.message : 'Failed to load class');
      } finally {
        setLoading(false);
      }
    };

    if (classId) {
      loadClassData();
    }
  }, [classId]);

  // Handle edit mode changes - only for content tab
  useEffect(() => {
    if (editMode === 'edit' && currentEditTab === null && activeTab === 'content') {
      setCurrentEditTab('content');
    } else if (editMode === 'view') {
      setCurrentEditTab(null);
    }
  }, [editMode, activeTab, currentEditTab]);

  // Notify parent of initial active tab
  useEffect(() => {
    onActiveTabChange?.(activeTab);
  }, [activeTab, onActiveTabChange]);

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading class...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
            <p className="text-red-600">Error loading class: {error}</p>
          </div>
          <button
            onClick={onCancel}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="p-6">
        <p className="text-gray-600">Class not found</p>
      </div>
    );
  }

  const TabButton = ({ tab, label, isActive }: { tab: TabType; label: string; isActive: boolean }) => (
    <button
      onClick={() => {
        setActiveTab(tab);
        onActiveTabChange?.(tab);
      }}
      className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
        isActive
          ? 'text-blue-600 border-blue-600 bg-blue-50'
          : 'text-gray-600 border-transparent hover:text-gray-900 hover:border-gray-300'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="bg-white h-full">
      <div className="p-6">
        {/* Class Title */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">{classData.title}</h1>
          <p className="text-gray-600 mt-1">Class Code: {classData.classCode}</p>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-gray-200 mb-6">
          <div className="flex space-x-0">
            <TabButton tab="content" label="Content" isActive={activeTab === 'content'} />
            <TabButton tab="announcements" label="Announcements" isActive={activeTab === 'announcements'} />
            <TabButton tab="submissions" label="Submissions/Grades" isActive={activeTab === 'submissions'} />
            <TabButton tab="people" label="People" isActive={activeTab === 'people'} />
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {activeTab === 'content' && (
            <ContentTab
              classData={classData}
              isEditing={currentEditTab === 'content'}
              editMode={editMode}
              onSave={onSave}
              onCancel={onCancel}
              saveRequested={saveRequested}
              onSaveComplete={onSaveComplete}
              router={router}
            />
          )}

          {activeTab === 'announcements' && (
            <AnnouncementsTab
              classData={classData}
              isEditing={currentEditTab === 'announcements'}
              editMode={editMode}
              onSave={onSave}
              onCancel={onCancel}
              saveRequested={saveRequested}
              onSaveComplete={onSaveComplete}
            />
          )}

          {activeTab === 'submissions' && (
            <SubmissionsTab
              classData={classData}
              isEditing={currentEditTab === 'submissions'}
              editMode={editMode}
              onSave={onSave}
              onCancel={onCancel}
              saveRequested={saveRequested}
              onSaveComplete={onSaveComplete}
            />
          )}

          {activeTab === 'people' && (
            <PeopleTab
              classData={classData}
              isEditing={currentEditTab === 'people'}
              editMode={editMode}
              onSave={onSave}
              onCancel={onCancel}
              saveRequested={saveRequested}
              onSaveComplete={onSaveComplete}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Tab Components
function ContentTab({ classData, isEditing, editMode, onSave, onCancel, saveRequested, onSaveComplete, router }: {
  classData: ClassData;
  isEditing: boolean;
  editMode: 'view' | 'edit' | 'new';
  onSave: () => void;
  onCancel: () => void;
  saveRequested: boolean;
  onSaveComplete: () => void;
  router: any;
}) {
  // Form data for info section
  const [infoFormData, setInfoFormData] = useState({
    title: classData.title,
    description: classData.description
  });

  // Form data for tutorials section
  const [tutorials, setTutorials] = useState<Tutorial[]>(classData.tutorials);
  const [availableTutorials, setAvailableTutorials] = useState<Tutorial[]>([]);
  const [tutorialSearchTerm, setTutorialSearchTerm] = useState("");
  const [loadingTutorials, setLoadingTutorials] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Load available tutorials when editing
  useEffect(() => {
    if (isEditing) {
      const loadTutorials = async () => {
        try {
          setLoadingTutorials(true);
          let response = await fetch('/api/tutorials?type=user&includePublic=true');
          if (response.ok) {
            const data = await response.json();
            if (!data.tutorials || data.tutorials.length === 0) {
              response = await fetch('/api/tutorials?type=public&limit=100');
              if (response.ok) {
                const publicData = await response.json();
                setAvailableTutorials(publicData.tutorials || []);
              } else {
                setAvailableTutorials([]);
              }
            } else {
              setAvailableTutorials(data.tutorials || []);
            }
          } else {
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
    }
  }, [isEditing]);

  // Handle save request from parent
  useEffect(() => {
    if (saveRequested && isEditing && !isSaving) {
      handleSave();
    }
  }, [saveRequested, isEditing, isSaving]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!infoFormData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!infoFormData.description.trim()) {
      newErrors.description = "Description is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSaving(true);
    try {
      // Save class info
      const infoResponse = await fetch(`/api/classes/${classData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: infoFormData.title,
          description: infoFormData.description,
        }),
      });

      if (!infoResponse.ok) {
        throw new Error('Failed to update class info');
      }

      // Save tutorials
      const tutorialsResponse = await fetch(`/api/classes/${classData.id}/tutorials`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tutorials: tutorials.map(tutorial => ({
            tutorialId: tutorial.id,
            displayOrder: tutorial.displayOrder
          }))
        }),
      });

      if (!tutorialsResponse.ok) {
        throw new Error('Failed to update class tutorials');
      }

      onSaveComplete();
    } catch (error) {
      console.error('Error updating class:', error);
      setErrors(prev => ({
        ...prev,
        submit: error instanceof Error ? error.message : 'Failed to update class'
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setInfoFormData({
      title: classData.title,
      description: classData.description
    });
    setTutorials(classData.tutorials);
    setErrors({});
    setTutorialSearchTerm("");
    onCancel();
  };

  const handleAddTutorial = (tutorial: any) => {
    const newTutorial: Tutorial = {
      id: tutorial.id,
      title: tutorial.title,
      description: tutorial.description,
      displayOrder: tutorials.length,
    };

    setTutorials(prev => [...prev, newTutorial]);
    setTutorialSearchTerm("");
  };

  const handleRemoveTutorial = (index: number) => {
    const newTutorials = tutorials.filter((_, i) => i !== index);
    const updatedTutorials = newTutorials.map((item, i) => ({
      ...item,
      displayOrder: i
    }));

    setTutorials(updatedTutorials);
  };

  const handleReorderTutorials = (fromIndex: number, toIndex: number) => {
    const newTutorials = [...tutorials];
    const [removed] = newTutorials.splice(fromIndex, 1);
    newTutorials.splice(toIndex, 0, removed);

    const updatedTutorials = newTutorials.map((item, i) => ({
      ...item,
      displayOrder: i
    }));

    setTutorials(updatedTutorials);
  };

  const filteredTutorials = availableTutorials.filter(tutorial =>
    !tutorials.some(attached => attached.id === tutorial.id) &&
    (tutorialSearchTerm === "" ||
     tutorial.title.toLowerCase().includes(tutorialSearchTerm.toLowerCase()) ||
     tutorial.description.toLowerCase().includes(tutorialSearchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-8">
      {/* Class Information Section */}
      <div className="space-y-4">
        {isEditing ? (
          <div className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                Title *
              </label>
              <input
                type="text"
                id="title"
                value={infoFormData.title}
                onChange={(e) => {
                  setInfoFormData(prev => ({ ...prev, title: e.target.value }));
                  if (errors.title) setErrors(prev => ({ ...prev, title: "" }));
                }}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.title ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter class title"
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description *
              </label>
              <textarea
                id="description"
                rows={4}
                value={infoFormData.description}
                onChange={(e) => {
                  setInfoFormData(prev => ({ ...prev, description: e.target.value }));
                  if (errors.description) setErrors(prev => ({ ...prev, description: "" }));
                }}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.description ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter class description"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {errors.description}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Class Code</label>
              <input
                type="text"
                value={classData.classCode}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 font-mono"
              />
              <p className="mt-1 text-sm text-gray-500">Class code cannot be changed</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold text-gray-900">{classData.title}</h1>
            <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{classData.description}</p>
            <p className="text-sm text-gray-500 font-mono">Class Code: {classData.classCode}</p>
          </div>
        )}
      </div>

      {/* Class Tutorials Section */}
      <div className="space-y-4">
        {isEditing ? (
          <div className="space-y-4">
            <div>
              <label htmlFor="tutorialSearch" className="block text-sm font-medium text-gray-700 mb-2">
                Search and Add Tutorials
              </label>
              <input
                type="text"
                id="tutorialSearch"
                value={tutorialSearchTerm}
                onChange={(e) => setTutorialSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Search tutorials by title or description..."
              />
            </div>

            {tutorialSearchTerm && (
              <div className="border border-gray-200 rounded-lg p-4 max-h-48 overflow-y-auto">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Available Tutorials</h4>
                {loadingTutorials ? (
                  <p className="text-sm text-gray-500">Loading tutorials...</p>
                ) : filteredTutorials.length === 0 ? (
                  <p className="text-sm text-gray-500">No tutorials found</p>
                ) : (
                  <div className="space-y-2">
                    {filteredTutorials.map((tutorial) => (
                      <div
                        key={tutorial.id}
                        className="flex items-center justify-between p-2 border border-gray-200 rounded bg-gray-50"
                      >
                        <div className="flex-1">
                          <div className="font-medium text-sm">{tutorial.title}</div>
                          <div className="text-xs text-gray-500">{tutorial.description}</div>
                        </div>
                        <button
                          onClick={() => handleAddTutorial(tutorial)}
                          className="ml-2 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">
                Class Tutorials ({tutorials.length})
              </h4>
              {tutorials.length === 0 ? (
                <p className="text-sm text-gray-500 py-4">
                  No tutorials assigned yet. Search and add tutorials above.
                </p>
              ) : (
                <div className="space-y-2">
                  {tutorials.map((tutorial, index) => (
                    <div
                      key={tutorial.id}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-white"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="text-sm font-medium text-gray-500">
                          {index + 1}.
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-sm">{tutorial.title}</div>
                          <div className="text-xs text-gray-500">{tutorial.description}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {index > 0 && (
                          <button
                            onClick={() => handleReorderTutorials(index, index - 1)}
                            className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800"
                          >
                            ↑
                          </button>
                        )}
                        {index < tutorials.length - 1 && (
                          <button
                            onClick={() => handleReorderTutorials(index, index + 1)}
                            className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800"
                          >
                            ↓
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveTutorial(index)}
                          className="px-2 py-1 text-xs text-red-600 hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {classData.tutorials.length === 0 ? (
              <p className="text-sm text-gray-500">No tutorials assigned to this class yet.</p>
            ) : (
              classData.tutorials.map((tutorial, index) => (
                <div key={tutorial.id} className="py-2">
                  <div className="font-medium text-sm">
                    {index + 1}.{" "}
                    <button
                      onClick={() => router.push(`/teach?tab=tutorials&tutorial=${tutorial.id}`)}
                      className="text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      {tutorial.title}
                    </button>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">{tutorial.description}</div>
                </div>
              ))
            )}
          </div>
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
    </div>
  );
}

function InfoTab({ classData, isEditing, editMode, onSave, onCancel, saveRequested, onSaveComplete }: {
  classData: ClassData;
  isEditing: boolean;
  editMode: 'view' | 'edit' | 'new';
  onSave: () => void;
  onCancel: () => void;
  saveRequested: boolean;
  onSaveComplete: () => void;
}) {
  const [formData, setFormData] = useState({
    title: classData.title,
    description: classData.description
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  // Handle save request from parent
  useEffect(() => {
    if (saveRequested && isEditing && !isSaving) {
      handleSave();
    }
  }, [saveRequested, isEditing, isSaving]);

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

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(`/api/classes/${classData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update class');
      }

      onSaveComplete();
    } catch (error) {
      console.error('Error updating class:', error);
      setErrors(prev => ({
        ...prev,
        submit: error instanceof Error ? error.message : 'Failed to update class'
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      title: classData.title,
      description: classData.description
    });
    setErrors({});
    onCancel();
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Class Information</h3>
      {isEditing ? (
        <div className="space-y-4">
          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              Title *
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
              placeholder="Enter class title"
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
              rows={4}
              value={formData.description}
              onChange={(e) => {
                setFormData(prev => ({ ...prev, description: e.target.value }));
                if (errors.description) setErrors(prev => ({ ...prev, description: "" }));
              }}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.description ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter class description"
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.description}
              </p>
            )}
          </div>

          {/* Class Code (read-only) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Class Code</label>
            <input
              type="text"
              value={classData.classCode}
              readOnly
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 font-mono"
            />
            <p className="mt-1 text-sm text-gray-500">Class code cannot be changed</p>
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
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Title</label>
            <p className="mt-1 text-sm text-gray-900">{classData.title}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <p className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{classData.description}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Class Code</label>
            <p className="mt-1 text-sm text-gray-900 font-mono">{classData.classCode}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Created</label>
            <p className="mt-1 text-sm text-gray-900">{new Date(classData.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function TutorialsTab({ classData, isEditing, editMode, onSave, onCancel, saveRequested, onSaveComplete }: {
  classData: ClassData;
  isEditing: boolean;
  editMode: 'view' | 'edit' | 'new';
  onSave: () => void;
  onCancel: () => void;
  saveRequested: boolean;
  onSaveComplete: () => void;
}) {
  const [tutorials, setTutorials] = useState<Tutorial[]>(classData.tutorials);
  const [availableTutorials, setAvailableTutorials] = useState<Tutorial[]>([]);
  const [tutorialSearchTerm, setTutorialSearchTerm] = useState("");
  const [loadingTutorials, setLoadingTutorials] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load available tutorials when editing
  useEffect(() => {
    if (isEditing) {
      const loadTutorials = async () => {
        try {
          setLoadingTutorials(true);
          // First try to fetch user's tutorials including public ones
          let response = await fetch('/api/tutorials?type=user&includePublic=true');
          if (response.ok) {
            const data = await response.json();
            console.log('ClassDetailView: Loaded user tutorials:', data.tutorials?.length || 0, 'tutorials');

            // If no tutorials found, fallback to public tutorials only
            if (!data.tutorials || data.tutorials.length === 0) {
              console.log('ClassDetailView: No user tutorials found, trying public tutorials...');
              response = await fetch('/api/tutorials?type=public&limit=100');
              if (response.ok) {
                const publicData = await response.json();
                console.log('ClassDetailView: Loaded public tutorials:', publicData.tutorials?.length || 0, 'tutorials');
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
    }
  }, [isEditing]);

  // Handle save request from parent
  useEffect(() => {
    if (saveRequested && isEditing && !isSaving) {
      handleSave();
    }
  }, [saveRequested, isEditing, isSaving]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`/api/classes/${classData.id}/tutorials`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tutorials: tutorials.map(tutorial => ({
            tutorialId: tutorial.id,
            displayOrder: tutorial.displayOrder
          }))
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update class tutorials');
      }

      onSaveComplete();
    } catch (error) {
      console.error('Error updating tutorials:', error);
      setErrors(prev => ({
        ...prev,
        submit: error instanceof Error ? error.message : 'Failed to update tutorials'
      }));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setTutorials(classData.tutorials);
    setErrors({});
    setTutorialSearchTerm("");
    onCancel();
  };

  const handleAddTutorial = (tutorial: any) => {
    const newTutorial: Tutorial = {
      id: tutorial.id,
      title: tutorial.title,
      description: tutorial.description,
      displayOrder: tutorials.length,
    };

    setTutorials(prev => [...prev, newTutorial]);
    setTutorialSearchTerm("");
  };

  const handleRemoveTutorial = (index: number) => {
    const newTutorials = tutorials.filter((_, i) => i !== index);
    // Update display orders
    const updatedTutorials = newTutorials.map((item, i) => ({
      ...item,
      displayOrder: i
    }));

    setTutorials(updatedTutorials);
  };

  const handleReorderTutorials = (fromIndex: number, toIndex: number) => {
    const newTutorials = [...tutorials];
    const [removed] = newTutorials.splice(fromIndex, 1);
    newTutorials.splice(toIndex, 0, removed);

    // Update display orders
    const updatedTutorials = newTutorials.map((item, i) => ({
      ...item,
      displayOrder: i
    }));

    setTutorials(updatedTutorials);
  };

  const filteredTutorials = availableTutorials.filter(tutorial =>
    !tutorials.some(attached => attached.id === tutorial.id) &&
    (tutorialSearchTerm === "" ||
     tutorial.title.toLowerCase().includes(tutorialSearchTerm.toLowerCase()) ||
     tutorial.description.toLowerCase().includes(tutorialSearchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Class Tutorials</h3>
      {isEditing ? (
        <div className="space-y-4">
          {/* Search */}
          <div>
            <label htmlFor="tutorialSearch" className="block text-sm font-medium text-gray-700 mb-2">
              Search and Add Tutorials
            </label>
            <input
              type="text"
              id="tutorialSearch"
              value={tutorialSearchTerm}
              onChange={(e) => setTutorialSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Search tutorials by title or description..."
            />
          </div>

          {/* Available Tutorials */}
          {tutorialSearchTerm && (
            <div className="border border-gray-200 rounded-lg p-4 max-h-48 overflow-y-auto">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Available Tutorials</h4>
              {loadingTutorials ? (
                <p className="text-sm text-gray-500">Loading tutorials...</p>
              ) : filteredTutorials.length === 0 ? (
                <p className="text-sm text-gray-500">No tutorials found</p>
              ) : (
                <div className="space-y-2">
                  {filteredTutorials.map((tutorial) => (
                    <div
                      key={tutorial.id}
                      className="flex items-center justify-between p-2 border border-gray-200 rounded bg-gray-50"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-sm">{tutorial.title}</div>
                        <div className="text-xs text-gray-500">{tutorial.description}</div>
                      </div>
                      <button
                        onClick={() => handleAddTutorial(tutorial)}
                        className="ml-2 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Current Tutorials */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Class Tutorials ({tutorials.length})
            </h4>
            {tutorials.length === 0 ? (
              <p className="text-sm text-gray-500 py-4">
                No tutorials assigned yet. Search and add tutorials above.
              </p>
            ) : (
              <div className="space-y-2">
                {tutorials.map((tutorial, index) => (
                  <div
                    key={tutorial.id}
                    className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-white"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="text-sm font-medium text-gray-500">
                        {index + 1}.
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-sm">{tutorial.title}</div>
                        <div className="text-xs text-gray-500">{tutorial.description}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {index > 0 && (
                        <button
                          onClick={() => handleReorderTutorials(index, index - 1)}
                          className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800"
                        >
                          ↑
                        </button>
                      )}
                      {index < tutorials.length - 1 && (
                        <button
                          onClick={() => handleReorderTutorials(index, index + 1)}
                          className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800"
                        >
                          ↓
                        </button>
                      )}
                      <button
                        onClick={() => handleRemoveTutorial(index)}
                        className="px-2 py-1 text-xs text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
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
        </div>
      ) : (
        <div className="space-y-3">
          {classData.tutorials.length === 0 ? (
            <p className="text-sm text-gray-500">No tutorials assigned to this class yet.</p>
          ) : (
            classData.tutorials.map((tutorial, index) => (
              <div key={tutorial.id} className="p-3 border border-gray-200 rounded-lg">
                <div className="font-medium text-sm">{index + 1}. {tutorial.title}</div>
                <div className="text-xs text-gray-500 mt-1">{tutorial.description}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function AnnouncementsTab({ classData, isEditing, editMode, onSave, onCancel, saveRequested, onSaveComplete }: {
  classData: ClassData;
  isEditing: boolean;
  editMode: 'view' | 'edit' | 'new';
  onSave: () => void;
  onCancel: () => void;
  saveRequested: boolean;
  onSaveComplete: () => void;
}) {
  const [showNewAnnouncementForm, setShowNewAnnouncementForm] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>(classData.announcements);
  const [isCreatingAnnouncement, setIsCreatingAnnouncement] = useState(false);

  // Update announcements when classData changes
  useEffect(() => {
    setAnnouncements(classData.announcements);
  }, [classData.announcements]);

  const handleCreateAnnouncement = async (announcementData: { title: string; content: string }) => {
    setIsCreatingAnnouncement(true);
    try {
      const response = await fetch(`/api/classes/${classData.id}/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(announcementData),
      });

      if (!response.ok) {
        throw new Error('Failed to create announcement');
      }

      const result = await response.json();
      const newAnnouncement = result.post;

      // Add the new announcement to the list
      setAnnouncements(prev => [newAnnouncement, ...prev]);
      setShowNewAnnouncementForm(false);
    } catch (error) {
      console.error('Error creating announcement:', error);
      // Handle error - you might want to show an error message
    } finally {
      setIsCreatingAnnouncement(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setShowNewAnnouncementForm(true)}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          New Announcement
        </button>
      </div>

      <div className="space-y-3">
        {(!announcements || announcements.length === 0) ? (
          <p className="text-sm text-gray-500">No announcements yet.</p>
        ) : (
          announcements.map((announcement) => (
            <div key={announcement.id} className="p-4 border border-gray-200 rounded-lg">
              <div className="font-medium text-sm">{announcement.title}</div>
              <div className="text-sm text-gray-700 mt-2">{announcement.content}</div>
              <div className="text-xs text-gray-500 mt-2">
                Posted: {new Date(announcement.createdAt).toLocaleDateString()}
              </div>
            </div>
          ))
        )}
      </div>

      {/* New Announcement Modal */}
      {showNewAnnouncementForm && (
        <NewAnnouncementModal
          onSave={handleCreateAnnouncement}
          onCancel={() => setShowNewAnnouncementForm(false)}
          isLoading={isCreatingAnnouncement}
        />
      )}
    </div>
  );
}

function SubmissionsTab({ classData, isEditing, editMode, onSave, onCancel, saveRequested, onSaveComplete }: {
  classData: ClassData;
  isEditing: boolean;
  editMode: 'view' | 'edit' | 'new';
  onSave: () => void;
  onCancel: () => void;
  saveRequested: boolean;
  onSaveComplete: () => void;
}) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Submissions & Grades</h3>
      {isEditing ? (
        <div className="space-y-4">
          <div className="text-sm text-blue-600 mb-4">
            Grading and submission management features will be implemented here
          </div>
          <p className="text-sm text-gray-500">
            Future functionality: Grade submissions, add comments, and manage assignment deadlines
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {(!classData.submissions || classData.submissions.length === 0) ? (
            <p className="text-sm text-gray-500">No submissions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Student</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Assignment</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Submitted</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {classData.submissions.map((submission) => (
                    <tr key={submission.id} className="border-t border-gray-200">
                      <td className="px-4 py-2 text-sm">{submission.userName}</td>
                      <td className="px-4 py-2 text-sm">{submission.assignmentTitle}</td>
                      <td className="px-4 py-2 text-sm">
                        {submission.isSubmitted ? (
                          <span className="text-green-600">
                            {submission.submittedAt ? new Date(submission.submittedAt).toLocaleDateString() : 'Yes'}
                          </span>
                        ) : (
                          <span className="text-red-600">Not submitted</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-sm">
                        {submission.grade ? (
                          <span className="font-medium">{submission.grade.grade}</span>
                        ) : (
                          <span className="text-gray-400">Not graded</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PeopleTab({ classData, isEditing, editMode, onSave, onCancel, saveRequested, onSaveComplete }: {
  classData: ClassData;
  isEditing: boolean;
  editMode: 'view' | 'edit' | 'new';
  onSave: () => void;
  onCancel: () => void;
  saveRequested: boolean;
  onSaveComplete: () => void;
}) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Class Members</h3>
      {isEditing ? (
        <div className="space-y-4">
          <div className="text-sm text-blue-600 mb-4">
            Member management features will be implemented here
          </div>
          <p className="text-sm text-gray-500">
            Future functionality: Add/remove students, invite by email, change roles
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {(!classData.members || classData.members.length === 0) ? (
            <p className="text-sm text-gray-500">No members yet.</p>
          ) : (
            <div className="space-y-2">
              {classData.members.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div>
                    <div className="font-medium text-sm">{member.userName}</div>
                    <div className="text-xs text-gray-500">{member.userEmail}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      Joined: {new Date(member.joinedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      member.role === 'teacher'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {member.role}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// New Announcement Modal Component
function NewAnnouncementModal({
  onSave,
  onCancel,
  isLoading
}: {
  onSave: (data: { title: string; content: string }) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    title: '',
    content: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.content.trim()) {
      newErrors.content = "Content is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSave(formData);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">New Announcement</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="announcementTitle" className="block text-sm font-medium text-gray-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              id="announcementTitle"
              value={formData.title}
              onChange={(e) => {
                setFormData(prev => ({ ...prev, title: e.target.value }));
                if (errors.title) setErrors(prev => ({ ...prev, title: "" }));
              }}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.title ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter announcement title"
              disabled={isLoading}
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="announcementContent" className="block text-sm font-medium text-gray-700 mb-1">
              Content *
            </label>
            <textarea
              id="announcementContent"
              rows={5}
              value={formData.content}
              onChange={(e) => {
                setFormData(prev => ({ ...prev, content: e.target.value }));
                if (errors.content) setErrors(prev => ({ ...prev, content: "" }));
              }}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                errors.content ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter announcement content"
              disabled={isLoading}
            />
            {errors.content && (
              <p className="mt-1 text-sm text-red-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.content}
              </p>
            )}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                'Save'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}