'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Line, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

// --- Type Definitions ---
interface KpiData {
  total_revenue: number;
  total_quantity_sold: number;
  store_count: number;
  product_count: number;
}

interface ProductData {
  product__name: string;
  product__ean: string;
  total_sold: number;
}

interface StoreSaleData {
  store_id: number;
  company_name: string;
  store_name: string;
  total_revenue: number;
  total_quantity: number;
}

interface WeeklyPerformance {
  labels: string[];
  revenue: number[];
  quantity: number[];
}

interface RevenueByCategory {
  labels: string[];
  values: number[];
}

interface DashboardData {
  kpis: KpiData;
  top_products: ProductData[];
  sales_by_store: StoreSaleData[];
  weekly_performance: WeeklyPerformance;
  revenue_by_category: RevenueByCategory;
}

// --- Main Component ---
export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/dashboard');
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const result: DashboardData = await response.json();
        result.kpis.total_revenue = Math.round(Number(result.kpis.total_revenue) * 100) / 100;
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
  }, []);

  if (loading) return <div className="text-center p-10">Loading...</div>;
  if (error) return <div className="text-center p-10 text-red-500">Error: {error}</div>;
  if (!data) return <div className="text-center p-10">No data found.</div>;

  // --- Chart Configurations ---
  const weeklyChartData = {
    labels: data.weekly_performance.labels,
    datasets: [
      {
        label: 'Revenue',
        data: data.weekly_performance.revenue,
        borderColor: 'rgba(75, 192, 192, 1)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        yAxisID: 'y',
        tension: 0.1
      },
      {
        label: 'Quantity',
        data: data.weekly_performance.quantity,
        borderColor: 'rgba(153, 102, 255, 1)',
        backgroundColor: 'rgba(153, 102, 255, 0.2)',
        yAxisID: 'y1',
        tension: 0.1
      },
    ],
  };

  const weeklyChartOptions = {
    responsive: true,
    plugins: {
        legend: { position: 'top' as const },
        title: { display: true, text: 'Weekly Performance' }
    },
    scales: {
      y: { type: 'linear' as const, display: true, position: 'left' as const },
      y1: { type: 'linear' as const, display: true, position: 'right' as const, grid: { drawOnChartArea: false } },
    },
  };

  const categoryChartData = {
    labels: data.revenue_by_category.labels,
    datasets: [
      {
        label: 'Revenue',
        data: data.revenue_by_category.values,
        backgroundColor: [
          '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'
        ],
      },
    ],
  };

  const categoryChartOptions = {
    responsive: true,
    plugins: {
        legend: { position: 'top' as const },
        title: { display: true, text: 'Revenue by Category' }
    }
  }

  // --- Render ---
  return (
    <div>
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Dashboard</h1>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
          <h2 className="text-sm font-bold text-gray-500 uppercase">Total Revenue</h2>
          <p className="text-3xl font-bold text-gray-800">${data.kpis.total_revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
          <h2 className="text-sm font-bold text-gray-500 uppercase">Quantity Sold</h2>
          <p className="text-3xl font-bold text-gray-800">{data.kpis.total_quantity_sold.toLocaleString()}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-yellow-500">
          <h2 className="text-sm font-bold text-gray-500 uppercase">Active Stores</h2>
          <p className="text-3xl font-bold text-gray-800">{data.kpis.store_count}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-red-500">
          <h2 className="text-sm font-bold text-gray-500 uppercase">Unique Products</h2>
          <p className="text-3xl font-bold text-gray-800">{data.kpis.product_count}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md">
          <Line options={weeklyChartOptions} data={weeklyChartData} />
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <Pie options={categoryChartOptions} data={categoryChartData} />
        </div>
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-bold mb-4">Top 10 Products</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white">
              <thead className="bg-gray-100">
                <tr>
                  <th className="py-2 px-4 text-left">Product</th>
                  <th className="py-2 px-4 text-left">Total Sold</th>
                </tr>
              </thead>
              <tbody>
                {data.top_products.map((product) => (
                  <tr key={product.product__ean} className="border-b hover:bg-gray-50">
                    <td className="py-2 px-4">
                        <Link href={`/product/${product.product__ean}`} className="text-blue-600 hover:underline">
                            {product.product__name}
                        </Link>
                    </td>
                    <td className="py-2 px-4">{product.total_sold.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sales by Store */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-bold mb-4">Sales by Store</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white">
              <thead className="bg-gray-100">
                <tr>
                  <th className="py-2 px-4 text-left">Store</th>
                  <th className="py-2 px-4 text-left">Revenue</th>
                  <th className="py-2 px-4 text-left">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {data.sales_by_store.map((store) => (
                  <tr key={store.store_id} className="border-b hover:bg-gray-50">
                    <td className="py-2 px-4">
                        <Link href={`/store/${store.store_id}`} className="text-blue-600 hover:underline">
                            {store.store_name}
                        </Link>
                        <span className="text-sm text-gray-500 block">{store.company_name}</span>
                    </td>
                    <td className="py-2 px-4">${store.total_revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="py-2 px-4">{store.total_quantity.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}