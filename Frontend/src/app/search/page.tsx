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

export default function SearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

      {loading ? (
        <p>Loading...</p>
      ) : initialQuery && (
        <div>
          <h3 className="text-xl font-semibold mb-4">Results for: "{initialQuery}"</h3>
          {results.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white">
                <thead className="bg-gray-800 text-white">
                  <tr>
                    <th className="text-left py-3 px-4 uppercase font-semibold text-sm">Product</th>
                    <th className="text-left py-3 px-4 uppercase font-semibold text-sm">Store</th>
                    <th className="text-left py-3 px-4 uppercase font-semibold text-sm">Week</th>
                    <th className="text-left py-3 px-4 uppercase font-semibold text-sm">Year</th>
                    <th className="text-left py-3 px-4 uppercase font-semibold text-sm">Quantity Sold</th>
                    <th className="text-left py-3 px-4 uppercase font-semibold text-sm">Total Revenue</th>
                  </tr>
                </thead>
                <tbody className="text-gray-700">
                  {results.map((item, index) => (
                    <tr key={index} className="border-b">
                      <td className="py-3 px-4">
                        <Link href={`/product/${item.product.ean}`} className="text-blue-600 hover:underline font-semibold">
                          {item.product.name}
                        </Link>
                        <br />
                        <small className="text-gray-500">EAN: {item.product.ean}</small>
                        {item.product.brand && <div className="text-sm text-gray-600">Brand: {item.product.brand}</div>}
                        {item.product.category && <div className="text-sm text-gray-600">Category: {item.product.category}</div>}
                      </td>
                      <td className="py-3 px-4">
                        <Link href={`/store/${item.report.store.id}`} className="text-blue-600 hover:underline">
                          {item.report.store.company.name} - {item.report.store.name}
                        </Link>
                        <br />
                        <small className="text-gray-500">{item.report.store.address}</small>
                      </td>
                      <td className="py-3 px-4">{item.report.week_number}</td>
                      <td className="py-3 px-4">{item.report.year}</td>
                      <td className="py-3 px-4">{item.quantity_sold}</td>
                      <td className="py-3 px-4">${item.total_revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No results found for this EAN.</p>
          )}
        </div>
      )}
    </div>
  );
}
