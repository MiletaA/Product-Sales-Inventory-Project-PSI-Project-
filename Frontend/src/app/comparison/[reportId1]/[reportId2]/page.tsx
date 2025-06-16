'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface ReportSummary {
  id: number;
  year: number;
  week_number: number;
  total_revenue: number;
  total_quantity_sold: number;
}

interface StoreInfo {
  id: number;
  name: string;
  company_name: string;
}

interface ProductInfo {
  ean: string;
  name: string;
}

interface SalesData {
  quantity_sold: number;
  total_revenue: number;
}

interface ComparisonItem {
  product: ProductInfo;
  sales1: SalesData | null;
  sales2: SalesData | null;
}

interface ComparisonData {
  report1: ReportSummary;
  report2: ReportSummary;
  store: StoreInfo;
  comparison_data: ComparisonItem[];
}

const ChangeIndicator = ({ current, previous }: { current: number, previous: number }) => {
    if (previous === 0) {
        return current > 0 ? <span className="text-xs ml-1 font-semibold text-green-500">(New)</span> : null;
    }
    const change = current - previous;
    const percentageChange = (change / Math.abs(previous)) * 100;

    if (Math.abs(percentageChange) < 0.1) return null;

    const color = change > 0 ? 'text-green-500' : 'text-red-500';
    const icon = change > 0 ? '▲' : '▼';

    return (
        <span className={`ml-2 text-xs font-semibold ${color}`}>
            {icon} {percentageChange.toFixed(2)}%
        </span>
    );
};

export default function ComparisonPage() {
  const params = useParams();
  const { reportId1, reportId2 } = params;

  const [data, setData] = useState<ComparisonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reportId1 || !reportId2) return;

    const fetchData = async () => {
      try {
        const response = await fetch(`/api/comparison/${reportId1}/${reportId2}`);
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const result: ComparisonData = await response.json();
        setData(result);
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

    fetchData();
  }, [reportId1, reportId2]);

  if (loading) return <div className="text-center p-10">Loading...</div>;
  if (error) return <div className="text-center p-10 text-red-500">Error: {error}</div>;
  if (!data) return <div className="text-center p-10">No comparison data found.</div>;

  const { report1, report2, store, comparison_data } = data;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-4 text-center text-gray-800">Week Comparison</h1>
      <p className="text-center text-lg text-gray-600 mb-8">{store.company_name} - {store.name}</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-800 border-b-2 border-blue-500 pb-2 mb-4">Week {report1.week_number}, {report1.year}</h2>
          <p className="text-gray-600">Total Revenue</p>
          <p className="text-3xl font-bold text-gray-900">${Number(report1.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-800 border-b-2 border-green-500 pb-2 mb-4">Week {report2.week_number}, {report2.year}</h2>
          <p className="text-gray-600">Total Revenue</p>
          <p className="text-3xl font-bold text-gray-900">${Number(report2.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>
      </div>

      <h2 className="text-2xl font-bold mb-4 text-center text-gray-800">Product Sales Comparison</h2>
      <div className="overflow-x-auto bg-white rounded-lg shadow-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" rowSpan={2} className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider align-middle">Product</th>
              <th scope="col" colSpan={2} className="py-3 px-6 text-center text-xs font-medium text-gray-500 uppercase tracking-wider border-l">Week {report1.week_number}</th>
              <th scope="col" colSpan={2} className="py-3 px-6 text-center text-xs font-medium text-gray-500 uppercase tracking-wider border-l">Week {report2.week_number}</th>
            </tr>
            <tr>
              <th scope="col" className="py-3 px-6 text-center text-xs font-medium text-gray-500 uppercase tracking-wider border-l">Units</th>
              <th scope="col" className="py-3 px-6 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Revenue</th>
              <th scope="col" className="py-3 px-6 text-center text-xs font-medium text-gray-500 uppercase tracking-wider border-l">Units</th>
              <th scope="col" className="py-3 px-6 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Revenue</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {comparison_data.length > 0 ? (
              comparison_data.map((item) => (
                <tr key={item.product.ean} className="hover:bg-gray-50">
                  <td className="py-4 px-6 whitespace-nowrap">
                    <Link href={`/product/${item.product.ean}`} className="text-blue-600 hover:underline font-semibold">
                      {item.product.name}
                    </Link>
                    <span className="text-sm text-gray-500 block">{item.product.ean}</span>
                  </td>
                  
                  {item.sales1 ? (
                    <>
                      <td className="py-4 px-6 text-center border-l">{item.sales1.quantity_sold.toLocaleString()}</td>
                      <td className="py-4 px-6 text-center">${Number(item.sales1.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    </>
                  ) : (
                    <td colSpan={2} className="py-4 px-6 text-center text-gray-500 italic border-l">No sales data</td>
                  )}

                  {item.sales2 ? (
                    <>
                      <td className="py-4 px-6 text-center border-l">
                        <div className="flex items-center justify-center">
                          {item.sales2.quantity_sold.toLocaleString()}
                          <ChangeIndicator current={item.sales2.quantity_sold} previous={item.sales1?.quantity_sold ?? 0} />
                        </div>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <div className="flex items-center justify-center">
                          ${Number(item.sales2.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          <ChangeIndicator current={item.sales2.total_revenue} previous={item.sales1?.total_revenue ?? 0} />
                        </div>
                      </td>
                    </>
                  ) : (
                    <td colSpan={2} className="py-4 px-6 text-center text-gray-500 italic border-l">No sales data</td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-4 px-6 text-center text-gray-500">No products to compare.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="text-center mt-8">
        <Link href={`/store/${store.id}`} className="inline-block bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors">
          Back to Store Details
        </Link>
      </div>
    </div>
  );
}
