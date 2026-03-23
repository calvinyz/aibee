import { Clock, MessageSquare, Users, Trophy, Calendar, BookOpen } from "lucide-react";

export default function CommunityPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          {/* Hero Section */}
          <div className="mb-16">
            <h1 className="text-4xl font-bold text-gray-900 mb-6">
              Community
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Connect with AI developers, share projects, and collaborate on innovative ideas
            </p>
          </div>

          {/* Placeholder Content */}
          <div className="bg-white rounded-xl shadow-lg p-12">
            <div className="flex justify-center mb-8"><Clock className="w-16 h-16 text-gray-400" /></div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Building Our Community
            </h2>
            <p className="text-gray-600 mb-8">
              We're creating a vibrant space where AI enthusiasts can connect, share knowledge,
              and collaborate on exciting projects. Join us soon!
            </p>

            {/* Feature Preview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><MessageSquare className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Discussions</h3>
                <p className="text-sm text-gray-600">Share ideas and get help from the community</p>
              </div>
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Users className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Collaboration</h3>
                <p className="text-sm text-gray-600">Find teammates for your next AI project</p>
              </div>
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Trophy className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Showcases</h3>
                <p className="text-sm text-gray-600">Display your AI creations and get feedback</p>
              </div>
            </div>

            {/* Additional Features */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Calendar className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Events & Meetups</h3>
                <p className="text-sm text-gray-600">Join virtual and local AI community events</p>
              </div>
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><BookOpen className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Resource Sharing</h3>
                <p className="text-sm text-gray-600">Discover and share AI tools and resources</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}