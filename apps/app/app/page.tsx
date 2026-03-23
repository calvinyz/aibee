import Link from "next/link";
import { Puzzle, Zap, Star } from "lucide-react";

export default function Home() {
  return (
    <main className="h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-4xl mx-auto px-6 text-center">
        {/* Hero Content */}
        <div className="mb-12">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Learn AI Programming
            <span className="block text-blue-600">the Fun Way</span>
          </h1>
          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto">
            AIBEE makes artificial intelligence accessible to everyone through visual block-based coding.
            Build AI projects without writing complex code!
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Link
            href="/login"
            className="inline-block px-8 py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors text-center"
          >
            Get Started Free
          </Link>
          <Link
            href="/tutorials"
            className="inline-block px-8 py-4 bg-white text-blue-600 font-semibold rounded-lg border-2 border-blue-600 hover:bg-blue-50 transition-colors text-center"
          >
            View Tutorials
          </Link>
        </div>

        {/* Simple Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-3xl mx-auto">
          <div className="text-center">
            <div className="flex justify-center mb-2"><Puzzle className="w-8 h-8 text-blue-600" /></div>
            <h3 className="font-semibold mb-1">Visual Programming</h3>
            <p className="text-sm text-gray-600">Drag and drop blocks</p>
          </div>
          <div className="text-center">
            <div className="flex justify-center mb-2"><Zap className="w-8 h-8 text-blue-600" /></div>
            <h3 className="font-semibold mb-1">Real-time Execution</h3>
            <p className="text-sm text-gray-600">See code run instantly</p>
          </div>
          <div className="text-center">
            <div className="flex justify-center mb-2"><Star className="w-8 h-8 text-blue-600" /></div>
            <h3 className="font-semibold mb-1">Community Sharing</h3>
            <p className="text-sm text-gray-600">Learn from others</p>
          </div>
        </div>
      </div>
    </main>
  );
}
