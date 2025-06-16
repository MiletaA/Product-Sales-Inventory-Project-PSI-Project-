'use client';

import Link from 'next/link';
import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
      // Optional: clear input after search and close mobile menu
      setSearchQuery('');
      setIsOpen(false);
    }
  };

  return (
    <nav className="bg-gray-800 text-white">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-4">
          <div>
            <Link href="/" className="text-white text-xl font-bold">
              PSI Project
            </Link>
          </div>

          {/* Centered Search Bar for Desktop */}
          <div className="hidden md:flex flex-grow justify-center px-4">
            <form onSubmit={handleSearchSubmit} className="w-full max-w-md">
              <div className="relative">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  className="w-full p-2 text-gray-900 bg-gray-200 rounded-lg focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
                <button type="submit" className="absolute top-0 right-0 p-2 text-white bg-blue-600 rounded-r-lg hover:bg-blue-700 focus:outline-none">
                  <svg className="w-5 h-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20">
                    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m19 19-4-4m0-7A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z"/>
                  </svg>
                </button>
              </div>
            </form>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-4">
            <Link href="/" className="text-gray-300 hover:text-white">
              Dashboard
            </Link>
            <Link href="/stores" className="text-gray-300 hover:text-white">
              Stores
            </Link>
            <Link href="/companies" className="text-gray-300 hover:text-white">
              Companies
            </Link>
            <Link href="/search" className="text-gray-300 hover:text-white">Search</Link>
            <Link href="/upload" className="text-gray-300 hover:text-white">Upload</Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsOpen(!isOpen)} className="text-white focus:outline-none">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={isOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}></path>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div className={`${isOpen ? 'block' : 'hidden'} md:hidden`}>
        <div className="px-4 pt-2 pb-3 border-b border-gray-700">
          <form onSubmit={handleSearchSubmit}>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full p-2 text-sm text-gray-900 bg-gray-200 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
          </form>
        </div>
        <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <Link href="/" onClick={() => setIsOpen(false)} className="block py-2 px-3 text-base font-medium text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
              Dashboard
            </Link>
            <Link href="/stores" onClick={() => setIsOpen(false)} className="block py-2 px-3 text-base font-medium text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
              Stores
            </Link>
            <Link href="/companies" onClick={() => setIsOpen(false)} className="block py-2 px-3 text-base font-medium text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
              Companies
            </Link>
            <Link href="/search" onClick={() => setIsOpen(false)} className="block py-2 px-3 text-base font-medium text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
              Search
            </Link>
            <Link href="/upload" onClick={() => setIsOpen(false)} className="block py-2 px-3 text-base font-medium text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
              Upload
            </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
