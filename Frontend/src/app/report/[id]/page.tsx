"use client";

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

interface Sale {
  product__ean: string;
  product__name: string;
  quantity_sold: number;
  total_revenue: number;
}

interface ReportData {
  report: {
    id: number;
    year: number;
    week_number: number;
    store: {
      id: number;
      name: string;
      company_name: string;
    };
  };
  sales_data: Sale[];
}

export default function ReportDetailPage() {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const params = useParams();
  const { id } = params;

  useEffect(() => {
    if (id) {
      const fetchReportData = async () => {
        try {
          const response = await fetch(`/api/report/${id}`);
          if (!response.ok) {
            throw new Error('Failed to fetch report data');
          }
          const data = await response.json();
          setReportData(data);
        } catch (err: unknown) {
          if (err instanceof Error) {
            setError(err.message);
          } else {
            setError('An unknown error occurred');
          }
        } finally {
          setLoading(false);
        }
      };

      fetchReportData();
    }
  }, [id]);

  if (loading) {
    return <div className="container mx-auto px-4 py-8">Loading...</div>;
  }

  if (error) {
    return <div className="container mx-auto px-4 py-8">Error: {error}</div>;
  }

  if (!reportData) {
    return <div className="container mx-auto px-4 py-8">No data found.</div>;
  }

  const { report, sales_data } = reportData;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-4">Report Details</h1>
      <div className="bg-white shadow-md rounded-lg p-6 mb-8">
        <h2 className="text-2xl font-semibold mb-4">Report Information</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-gray-600">Store</p>
            <p className="text-lg font-medium">{report.store.name}</p>
          </div>
          <div>
            <p className="text-gray-600">Company</p>
            <p className="text-lg font-medium">{report.store.company_name}</p>
          </div>
          <div>
            <p className="text-gray-600">Year</p>
            <p className="text-lg font-medium">{report.year}</p>
          </div>
          <div>
            <p className="text-gray-600">Week</p>
            <p className="text-lg font-medium">{report.week_number}</p>
          </div>
        </div>
      </div>

      <h2 className="text-2xl font-semibold mb-4">Sales Data</h2>
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200">
          <thead>
            <tr className="bg-gray-100">
              <th className="py-2 px-4 border-b">EAN</th>
              <th className="py-2 px-4 border-b">Product Name</th>
              <th className="py-2 px-4 border-b">Quantity Sold</th>
              <th className="py-2 px-4 border-b">Total Revenue</th>
            </tr>
          </thead>
          <tbody>
            {sales_data.map((sale) => (
              <tr key={sale.product__ean}>
                <td className="py-2 px-4 border-b">{sale.product__ean}</td>
                <td className="py-2 px-4 border-b">{sale.product__name}</td>
                <td className="py-2 px-4 border-b">{sale.quantity_sold}</td>
                <td className="py-2 px-4 border-b">{sale.total_revenue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
