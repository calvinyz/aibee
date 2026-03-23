'use client';

import { useClassData } from '@/lib/hooks/useLearn';
import LoadingSpinner from '../ui/LoadingSpinner';
import TutorialCard from './TutorialCard';
import PostCard from './PostCard';

interface ClassOverviewProps {
  classId: string;
}

export default function ClassOverview({ classId }: ClassOverviewProps) {
  const { data: classData, loading, error } = useClassData(classId);

  if (loading) {
    return <LoadingSpinner message="Loading class data..." />;
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-red-600">
          Error loading class: {error}
        </div>
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="p-6">
        <div className="text-gray-600">
          Class not found
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Class Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">{classData.class.title}</h1>
        {classData.class.description && (
          <p className="text-gray-600 mt-2">{classData.class.description}</p>
        )}
        <div className="text-sm text-gray-500 mt-1">
          Class Code: <span className="font-mono font-medium">{classData.class.classCode}</span>
        </div>
      </div>

      {/* Tutorials Section */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Tutorials</h2>
        {classData.tutorials.length === 0 ? (
          <div className="text-gray-500 text-center py-8 bg-gray-50 rounded-lg">
            No tutorials available yet. Your teacher will add tutorials to this class.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classData.tutorials.map((tutorial) => (
              <TutorialCard key={tutorial.id} tutorial={tutorial} />
            ))}
          </div>
        )}
      </div>

      {/* Announcements Section */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Announcements</h2>
        {classData.posts.length === 0 ? (
          <div className="text-gray-500 text-center py-8 bg-gray-50 rounded-lg">
            No announcements yet. Your teacher will post announcements here.
          </div>
        ) : (
          <div className="space-y-4">
            {classData.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}