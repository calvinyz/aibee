'use client';

import { useTutorialData } from '@/lib/hooks/useLearn';
import LoadingSpinner from '../ui/LoadingSpinner';
import MaterialItem from './MaterialItem';

interface TutorialViewProps {
  tutorialId: string;
}

export default function TutorialView({ tutorialId }: TutorialViewProps) {
  const { data: tutorialData, loading, error } = useTutorialData(tutorialId);

  if (loading) {
    return <LoadingSpinner message="Loading tutorial data..." />;
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-red-600">
          Error loading tutorial: {error}
        </div>
      </div>
    );
  }

  if (!tutorialData) {
    return (
      <div className="p-6">
        <div className="text-gray-600">
          Tutorial not found
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Topic Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">{tutorialData.tutorial.title}</h1>
        {tutorialData.tutorial.description && (
          <p className="text-gray-600 mt-2">{tutorialData.tutorial.description}</p>
        )}
      </div>

      {/* Tutorials List */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Tutorials</h2>

        {tutorialData.materials?.length === 0 ? (
          <div className="text-gray-500 text-center py-8 bg-gray-50 rounded-lg">
            No tutorials in this topic yet. Your teacher will add tutorials here.
          </div>
        ) : (
          tutorialData.materials?.map((material) => (
            <MaterialItem
              key={material.id}
              material={material}
            />
          ))
        )}
      </div>
    </div>
  );
}