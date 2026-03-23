import type { ClassPost } from '@/lib/db/types';
import { Megaphone } from 'lucide-react';

interface PostCardProps {
  post: ClassPost & { author: { id: string; name: string | null; email: string } };
}

export default function PostCard({ post }: PostCardProps) {
  // All posts are announcements since there's no type field in the schema
  const getPostIcon = () => {
    return <Megaphone className="w-5 h-5 text-blue-600" />;
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(date));
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-start justify-between mb-3"> {/* TODO: Add a pin icon to the left of the title */}
        <div className="flex items-center">
          <span className="mr-2">{getPostIcon()}</span>
          <h3 className="font-semibold text-gray-900">{post.title}</h3>
        </div>
        <div className="text-sm text-gray-500">
          {formatDate(post.createdAt)}
        </div>
      </div>

      <div className="text-gray-700 text-sm mb-3 whitespace-pre-wrap">
        {post.content}
      </div>

      <div className="text-xs text-gray-500">
        By {post.author.name || post.author.email}
      </div>
    </div>
  );
}