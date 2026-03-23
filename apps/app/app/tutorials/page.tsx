import { BookOpen, Clock, Target, Wrench, Brain } from "lucide-react";

export default function TutorialsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          {/* Hero Section */}
          <div className="mb-16">
            <h1 className="text-4xl font-bold text-gray-900 mb-6">
              Tutorials
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Learn AI development with step-by-step guides and hands-on tutorials
            </p>
          </div>

          {/* Placeholder Content */}
          <div className="bg-white rounded-xl shadow-lg p-12">
            <div className="flex justify-center mb-8"><Clock className="w-16 h-16 text-gray-400" /></div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Coming Soon
            </h2>
            <p className="text-gray-600 mb-8">
              We're preparing comprehensive tutorials to help you master AI development.
              Stay tuned for interactive learning experiences!
            </p>

            {/* Feature Preview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Target className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Beginner Friendly</h3>
                <p className="text-sm text-gray-600">Start from basics and build up your skills</p>
              </div>
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Wrench className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Hands-on Projects</h3>
                <p className="text-sm text-gray-600">Learn by building real AI applications</p>
              </div>
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Brain className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Expert Guidance</h3>
                <p className="text-sm text-gray-600">Learn from AI industry professionals</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}