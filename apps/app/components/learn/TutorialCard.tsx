import Link from 'next/link';
import type { Material } from '@/lib/db/types';
import MaterialItem from './MaterialItem';

interface Tutorial {
  id: string;
  title: string;
  description: string;
}

interface TutorialCardProps {
  tutorial: Tutorial;
  materials?: Material[];
}

export default function TutorialCard({ tutorial, materials = [] }: TutorialCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      {/* Tutorial Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">{tutorial.title}</h3>
          {tutorial.description && (
            <p className="text-gray-600">{tutorial.description}</p>
          )}
        </div>
        <Link
          href={`/workspace?tutorial=${tutorial.id}`}
          className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium whitespace-nowrap"
        >
          Open Tutorial
        </Link>
      </div>

      {/* Materials */}
      {materials && materials.length > 0 && (
        <div>
          <h4 className="font-medium mb-3 text-gray-900">Materials</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {materials.map((material) => (
              <MaterialItem key={material.id} material={material} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}