import type { Material } from '@/lib/db/types';
import { PlayIcon, PhotoIcon, LinkIcon } from '@heroicons/react/24/outline';

interface MaterialItemProps {
  material: Material;
}

export default function MaterialItem({ material }: MaterialItemProps) {
  const getMaterialIcon = (type: string) => {
    switch (type) {
      case 'video':
        return <PlayIcon className="w-5 h-5 text-red-500" />;
      case 'image':
        return <PhotoIcon className="w-5 h-5 text-green-500" />;
      case 'web_link':
        return <LinkIcon className="w-5 h-5 text-blue-500" />;
      default:
        return <LinkIcon className="w-5 h-5 text-gray-500" />;
    }
  };

  const getMaterialTypeLabel = (type: string) => {
    switch (type) {
      case 'video':
        return 'Video';
      case 'image':
        return 'Image';
      case 'web_link':
        return 'Link';
      default:
        return 'Material';
    }
  };

  const handleClick = () => {
    if (material.url) {
      window.open(material.url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      className={`border border-gray-200 rounded-lg p-3 ${
        material.url ? 'cursor-pointer hover:bg-gray-50' : ''
      } transition-colors`}
      onClick={material.url ? handleClick : undefined}
    >
      <div className="flex items-center mb-2">
        {getMaterialIcon(material.type)}
        <span className="ml-2 font-medium text-gray-900">{material.title}</span>
      </div>

      <div className="text-xs text-gray-500 mb-2">
        {getMaterialTypeLabel(material.type)}
      </div>

      {material.content && (
        <p className="text-sm text-gray-600 line-clamp-2">{material.content}</p>
      )}

      {material.url && (
        <div className="mt-2">
          <span className="text-xs text-blue-600 hover:text-blue-800">
            Click to open
          </span>
        </div>
      )}
    </div>
  );
}