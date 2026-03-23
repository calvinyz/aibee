'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, BookOpen, Rocket } from 'lucide-react';
import ClassesView from '@/components/learn/ClassesView';
import TutorialsView from '@/components/learn/TutorialsView';
import ProjectsView from '@/components/learn/ProjectsView';

export default function LearnPage() {
  const [activeTab, setActiveTab] = useState<'student' | 'tutorials' | 'projects'>('student');
  const router = useRouter();

  // Action button handlers
  const handleJoinClass = () => {
    // Handle join class logic
    console.log('Join class clicked');
    // This will be implemented to show join class dialog/modal
  };

  const handleImportTutorial = () => {
    // Redirect to tutorials page for importing
    router.push('/tutorials');
  };

  const handleNewProject = () => {
    // TODO: Implement new project creation
    console.log('New project clicked - to be implemented');
  };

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
      className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
        isActive
          ? 'border-blue-500 text-blue-600 bg-blue-50'
          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
      }`}
    >
      <span className="inline-flex items-center gap-2">{icon}{label}</span>
    </button>
  );

  const ActionButton = ({
    label,
    onClick,
    variant = 'primary'
  }: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary';
  }) => {
    const buttonClasses = variant === 'primary'
      ? 'px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium'
      : 'px-4 py-2 bg-white text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors text-sm font-medium';

    return (
      <button onClick={onClick} className={buttonClasses}>
        {label}
      </button>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-60px)] bg-gray-50">
      {/* Tab Header with Action Buttons */}
      <div className="bg-white border-b border-gray-200">
        <div className="flex justify-between items-center">
          {/* Tab Buttons */}
          <div className="flex">
            <TabButton
              tab="student"
              icon={<GraduationCap className="w-4 h-4" />}
              label="Classes"
              isActive={activeTab === 'student'}
              onClick={() => setActiveTab('student')}
            />
            <TabButton
              tab="tutorials"
              icon={<BookOpen className="w-4 h-4" />}
              label="Tutorials"
              isActive={activeTab === 'tutorials'}
              onClick={() => setActiveTab('tutorials')}
            />
            <TabButton
              tab="projects"
              icon={<Rocket className="w-4 h-4" />}
              label="Projects"
              isActive={activeTab === 'projects'}
              onClick={() => setActiveTab('projects')}
            />
          </div>

          {/* Action Buttons */}
          <div className="px-6 py-3">
            {activeTab === 'student' && (
              <ActionButton
                label="Join Class"
                onClick={handleJoinClass}
                variant="primary"
              />
            )}
            {activeTab === 'tutorials' && (
              <ActionButton
                label="Import Tutorial"
                onClick={handleImportTutorial}
                variant="secondary"
              />
            )}
            {activeTab === 'projects' && (
              <ActionButton
                label="New Project"
                onClick={handleNewProject}
                variant="primary"
              />
            )}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'student' ? (
          <ClassesView />
        ) : activeTab === 'tutorials' ? (
          <TutorialsView />
        ) : (
          <ProjectsView />
        )}
      </div>
    </div>
  );
}