"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import UserMenu from "./UserMenu";

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { data: session } = useSession();
  const pathname = usePathname();

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <>
      {/* Desktop and Mobile Header */}
      <header className="fixed top-0 left-0 right-0 z-50 h-[60px] bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="h-full px-4 mx-auto flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center">
              <Image
                src="/logo.png"
                alt="AIBEE Logo"
                width={40}
                height={40}
                className="mr-2"
              />
              <span className="text-xl font-semibold text-gray-900">AIBEE</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link
              href="/"
              className={`text-sm font-medium transition-colors ${
                pathname === "/"
                  ? "text-blue-600 font-semibold"
                  : "text-gray-700 hover:text-blue-600"
              }`}
            >
              Home
            </Link>
            <Link
              href="/get-started"
              className={`text-sm font-medium transition-colors ${
                pathname === "/get-started"
                  ? "text-blue-600 font-semibold"
                  : "text-gray-700 hover:text-blue-600"
              }`}
            >
              Get Started
            </Link>
            <Link
              href="/tutorials"
              className={`text-sm font-medium transition-colors ${
                pathname === "/tutorials"
                  ? "text-blue-600 font-semibold"
                  : "text-gray-700 hover:text-blue-600"
              }`}
            >
              Tutorials
            </Link>
            <Link
              href="/community"
              className={`text-sm font-medium transition-colors ${
                pathname === "/community"
                  ? "text-blue-600 font-semibold"
                  : "text-gray-700 hover:text-blue-600"
              }`}
            >
              Community
            </Link>
            {session && (
              <>
                <Link
                  href="/learn"
                  className={`text-sm font-medium transition-colors ${
                    pathname === "/learn"
                      ? "text-blue-600 font-semibold"
                      : "text-gray-700 hover:text-blue-600"
                  }`}
                >
                  Learn
                </Link>
                <Link
                  href="/teach"
                  className={`text-sm font-medium transition-colors ${
                    pathname === "/teach"
                      ? "text-blue-600 font-semibold"
                      : "text-gray-700 hover:text-blue-600"
                  }`}
                >
                  Teach
                </Link>
                <Link
                  href="/workspace"
                  className={`text-sm font-medium transition-colors ${
                    pathname === "/workspace"
                      ? "text-blue-600 font-semibold"
                      : "text-gray-700 hover:text-blue-600"
                  }`}
                >
                  Workspace
                </Link>
              </>
            )}
            {session ? (
              <UserMenu session={session} />
            ) : (
              <Link
                href="/login"
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                Login/Signup
              </Link>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button
            onClick={toggleMobileMenu}
            className="md:hidden w-10 h-10 flex items-center justify-center"
            aria-label="Toggle menu"
          >
            <span className="text-2xl">≡</span>
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-white">
          <div className="p-4">
            <button
              onClick={toggleMobileMenu}
              className="mb-8 text-gray-700 text-lg"
              aria-label="Close menu"
            >
              × Close
            </button>
            <nav className="flex flex-col space-y-4">
              <Link
                href="/"
                className={`py-3 px-4 rounded-lg transition-colors ${
                  pathname === "/"
                    ? "text-blue-600 bg-blue-50 font-semibold"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
                onClick={toggleMobileMenu}
              >
                Home
              </Link>
              <Link
                href="/get-started"
                className={`py-3 px-4 rounded-lg transition-colors ${
                  pathname === "/get-started"
                    ? "text-blue-600 bg-blue-50 font-semibold"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
                onClick={toggleMobileMenu}
              >
                Get Started
              </Link>
              <Link
                href="/tutorials"
                className={`py-3 px-4 rounded-lg transition-colors ${
                  pathname === "/tutorials"
                    ? "text-blue-600 bg-blue-50 font-semibold"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
                onClick={toggleMobileMenu}
              >
                Tutorials
              </Link>
              <Link
                href="/community"
                className={`py-3 px-4 rounded-lg transition-colors ${
                  pathname === "/community"
                    ? "text-blue-600 bg-blue-50 font-semibold"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
                onClick={toggleMobileMenu}
              >
                Community
              </Link>
              {session && (
                <>
                  <Link
                    href="/learn"
                    className={`py-3 px-4 rounded-lg transition-colors ${
                      pathname === "/learn"
                        ? "text-blue-600 bg-blue-50 font-semibold"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                    onClick={toggleMobileMenu}
                  >
                    Learn
                  </Link>
                  <Link
                    href="/teach"
                    className={`py-3 px-4 rounded-lg transition-colors ${
                      pathname === "/teach"
                        ? "text-blue-600 bg-blue-50 font-semibold"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                    onClick={toggleMobileMenu}
                  >
                    Teach
                  </Link>
                  <Link
                    href="/workspace"
                    className={`py-3 px-4 rounded-lg transition-colors ${
                      pathname === "/workspace"
                        ? "text-blue-600 bg-blue-50 font-semibold"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                    onClick={toggleMobileMenu}
                  >
                    Workspace
                  </Link>
                </>
              )}
              {session ? (
                <>
                  {/* User Info */}
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center space-x-3 px-4 py-3">
                      {session.user?.image ? (
                        <Image
                          src={session.user.image}
                          alt={session.user.name || "User profile"}
                          width={40}
                          height={40}
                          className="rounded-full"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
                          {session.user?.name?.[0]?.toUpperCase() ||
                            session.user?.email?.[0]?.toUpperCase() ||
                            "U"}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {session.user?.name || "User"}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {session.user?.email}
                        </p>
                      </div>
                    </div>
                  </div>
                  <Link
                    href="#"
                    className="py-3 px-4 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                    onClick={toggleMobileMenu}
                  >
                    User Settings
                  </Link>
                  <div className="pt-4">
                    <button
                      onClick={() => {
                        toggleMobileMenu();
                        signOut({ callbackUrl: "/login" });
                      }}
                      className="w-full py-3 px-4 bg-gray-200 text-gray-700 text-center rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Sign out
                    </button>
                  </div>
                </>
              ) : (
                <div className="pt-4 border-t border-gray-200">
                  <Link
                    href="/login"
                    className="block py-3 px-4 bg-blue-600 text-white text-center rounded-lg hover:bg-blue-700 transition-colors"
                    onClick={toggleMobileMenu}
                  >
                    Try AIBEE
                  </Link>
                </div>
              )}
            </nav>
          </div>
        </div>
      )}

      {/* Spacer to prevent content from going under fixed header */}
      <div className="h-[60px]"></div>
    </>
  );
}
