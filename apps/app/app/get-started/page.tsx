import { Clock, BookOpen, Gamepad2, Zap, Target, Lightbulb } from "lucide-react";

export default function GetStartedPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          {/* Hero Section */}
          <div className="mb-16">
            <h1 className="text-4xl font-bold text-gray-900 mb-6">
              Get Started
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Begin your AI development journey with guided onboarding and hands-on tutorials
            </p>
          </div>

          {/* Placeholder Content */}
          <div className="bg-white rounded-xl shadow-lg p-12">
            <div className="flex justify-center mb-8"><Clock className="w-16 h-16 text-gray-400" /></div>
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Launching Soon
            </h2>
            <p className="text-gray-600 mb-8">
              We're crafting the perfect onboarding experience to help you get up and running
              with AI development quickly and easily.
            </p>

            {/* Feature Preview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><BookOpen className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Quick Start Guide</h3>
                <p className="text-sm text-gray-600">Step-by-step introduction to the AIBEE platform</p>
              </div>
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Gamepad2 className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Interactive Tutorial</h3>
                <p className="text-sm text-gray-600">Learn by doing with our hands-on walkthrough</p>
              </div>
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Zap className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Quick Setup</h3>
                <p className="text-sm text-gray-600">Get your development environment ready in minutes</p>
              </div>
            </div>

            {/* Additional Features */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Target className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">Personalized Learning Path</h3>
                <p className="text-sm text-gray-600">Tailored experience based on your skill level and goals</p>
              </div>
              <div className="p-6 bg-gray-50 rounded-lg">
                <div className="flex justify-center mb-4"><Lightbulb className="w-8 h-8 text-blue-600" /></div>
                <h3 className="font-semibold mb-2">First Project</h3>
                <p className="text-sm text-gray-600">Build your first AI project with guided assistance</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}