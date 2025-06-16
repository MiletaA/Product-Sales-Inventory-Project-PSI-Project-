'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface Store {
  id: number;
  name: string;
  company_name: string;
  total_revenue: number;
  total_quantity_sold: number;
}

interface StoreListData {
  stores: Store[];
}

export default function StoresPage() {
  const [data, setData] = useState<StoreListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/stores/');
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const result: StoreListData = await response.json();
        // Fix for total_revenue being a string
        const transformedStores = result.stores.map(store => ({
          ...store,
          total_revenue: typeof store.total_revenue === 'string' ? parseFloat(store.total_revenue) : store.total_revenue,
        }));
        setData({ stores: transformedStores });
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
  }, []);

  if (loading) return <div className="text-center p-10">Loading...</div>;
  if (error) return <div className="text-center p-10 text-red-500">Error: {error}</div>;
  if (!data) return <div className="text-center p-10">No stores found.</div>;

  const totalStores = data.stores.length;
  const totalRevenue = data.stores.reduce((acc, store) => acc + store.total_revenue, 0);
  const totalQuantity = data.stores.reduce((acc, store) => acc + store.total_quantity_sold, 0);

  const chartData = {
    labels: data.stores.map((store) => store.name),
    datasets: [
      {
        label: 'Total Revenue',
        data: data.stores.map((store) => store.total_revenue),
        backgroundColor: 'rgba(75, 192, 192, 0.6)',
        borderColor: 'rgba(75, 192, 192, 1)',
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Total Revenue per Store',
      },
    },
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Stores Overview</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow-md flex flex-col justify-between">
          <h3 className="text-lg font-semibold text-gray-500">Total Stores</h3>
          <p className="text-4xl font-bold text-gray-800">{totalStores}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md flex flex-col justify-between">
          <h3 className="text-lg font-semibold text-gray-500">Total Revenue</h3>
          <p className="text-4xl font-bold text-gray-800">${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md flex flex-col justify-between">
          <h3 className="text-lg font-semibold text-gray-500">Total Items Sold</h3>
          <p className="text-4xl font-bold text-gray-800">{totalQuantity.toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* All Stores Table */}
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-bold mb-4">All Stores</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white">
              <thead className="bg-gray-100">
                <tr>
                  <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600 uppercase">Store Name</th>
                  <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600 uppercase">Company</th>
                  <th className="py-3 px-4 text-right text-sm font-semibold text-gray-600 uppercase">Revenue</th>
                  <th className="py-3 px-4 text-right text-sm font-semibold text-gray-600 uppercase">Items Sold</th>
                </tr>
              </thead>
              <tbody>
                {data.stores.map((store) => (
                  <tr key={store.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <Link href={`/store/${store.id}`} className="text-blue-600 hover:underline font-medium">
                        {store.name}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{store.company_name}</td>
                    <td className="py-3 px-4 text-right text-green-600 font-semibold">${store.total_revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="py-3 px-4 text-right text-gray-700">{store.total_quantity_sold.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Revenue Chart */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-bold mb-4">Revenue per Store</h2>
          <Bar options={chartOptions} data={chartData} />
        </div>
      </div>
    </div>
  );
}
