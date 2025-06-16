"use client";

import { useState, useEffect, FormEvent } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface SearchResult {
  report: {
    store: {
      id: number;
      company: {
        name: string;
      };
      name: string;
      address: string;
    };
    week_number: number;
    year: number;
  };
  product: {
    ean: string;
    name: string;
    brand?: string | null;
    category?: string | null;
  };
  quantity_sold: number;
  total_revenue: string;
}

export default function SearchComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(!!initialQuery);


  const fetchResults = async (searchQuery: string) => {
    if (!searchQuery) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      // The API endpoint is proxied by Next.js, so we use a relative path.
      const response = await fetch(`/api/search/?q=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setResults(data.results || []);
    } catch (error) {
      console.error('Error fetching search results:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      fetchResults(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault(); // Prevent full page reload
    router.push(`/search?q=${query}`);
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Product Search</h1>
      <form onSubmit={handleSubmit} className="mb-6 flex items-center">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for products, brands, stores..."
          className="w-full p-3 border border-gray-300 rounded-l-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
        />
        <button type="submit" className="px-6 py-3 bg-blue-600 text-white rounded-r-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition disabled:bg-gray-400"
          disabled={loading || !query.trim()}
        >
          {loading ? '...' : 'Search'}
        </button>
      </form>

      {loading && <p className="text-center">Loading...</p>}

      {!loading && searched && (
        <div>
          <h3 className="text-xl font-semibold mb-4">Results for: &quot;{initialQuery}&quot;</h3>
          {results.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white shadow-md rounded-lg">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="py-3 px-4 text-left">Product</th>
                    <th className="py-3 px-4 text-left">Store</th>
                    <th className="py-3 px-4 text-left">Week/Year</th>
                    <th className="py-3 px-4 text-left">Quantity</th>
                    <th className="py-3 px-4 text-left">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((item, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="py-2 px-4">
                        <Link href={`/product/${item.product.ean}`} className="text-blue-600 hover:underline">
                          {item.product.name}
                        </Link>
                        <div className="text-sm text-gray-500">{item.product.brand || 'N/A'} - EAN: {item.product.ean}</div>
                      </td>
                      <td className="py-2 px-4">{item.report.store.name}</td>
                      <td className="py-2 px-4">{item.report.week_number}/{item.report.year}</td>
                      <td className="py-2 px-4">{item.quantity_sold.toLocaleString()}</td>
                      <td className="py-2 px-4">${parseFloat(item.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No results found for your query.</p>
          )}
        </div>
      )}

      {!loading && !searched && (
        <p className="text-center text-gray-500">Please enter a search term to find products.</p>
      )}
    </div>
  );
}
