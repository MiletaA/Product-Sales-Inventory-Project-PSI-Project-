'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface Sale {
  report__year: number;
  report__week_number: number;
  report__store__name: string;
  quantity_sold: number;
  total_revenue: string;
}

interface ProductDetailData {
  product: {
    ean: string;
    name: string;
    brand: string | null;
    category: string | null;
  };
  sales_history: Sale[];
  total_sales: {
    total_quantity: number;
    total_revenue: number;
  };
  chart_data: {
    labels: string[];
    quantity: number[];
    revenue: number[];
  };
}

export default function ProductDetail() {
  const params = useParams();
  const ean = params.ean as string;
  const [data, setData] = useState<ProductDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ean) return;

    const fetchData = async () => {
      try {
        const response = await fetch(`/api/product/${ean}`);
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const result: ProductDetailData = await response.json();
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
  }, [ean]);

  if (loading) return <div className="text-center p-10">Loading...</div>;
  if (error) return <div className="text-center p-10 text-red-500">Error: {error}</div>;
  if (!data) return <div className="text-center p-10">No data found for product.</div>;

  const chartData = {
    labels: data.chart_data.labels,
    datasets: [
      {
        label: 'Total Revenue',
        data: data.chart_data.revenue,
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.5)',
        yAxisID: 'y',
      },
      {
        label: 'Total Quantity Sold',
        data: data.chart_data.quantity,
        borderColor: 'rgb(53, 162, 235)',
        backgroundColor: 'rgba(53, 162, 235, 0.5)',
        yAxisID: 'y1',
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    interaction: {
        mode: 'index' as const,
        intersect: false,
    },
    stacked: false,
    plugins: {
        title: {
            display: true,
            text: 'Weekly Sales Performance',
        },
    },
    scales: {
        y: {
            type: 'linear' as const,
            display: true,
            position: 'left' as const,
            title: {
                display: true,
                text: 'Revenue ($)',
            },
        },
        y1: {
            type: 'linear' as const,
            display: true,
            position: 'right' as const,
            title: {
                display: true,
                text: 'Quantity Sold',
            },
            grid: {
                drawOnChartArea: false,
            },
        },
    },
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2 text-gray-800">{data.product.name}</h1>
      <div className="mb-6 text-gray-600">
          <p><span className="font-semibold">EAN:</span> {data.product.ean}</p>
          <p><span className="font-semibold">Brand:</span> {data.product.brand || 'N/A'}</p>
          <p><span className="font-semibold">Category:</span> {data.product.category || 'N/A'}</p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <h2 className="text-xl font-bold mb-4">Weekly Sales Performance</h2>
        <Line options={chartOptions} data={chartData} />
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <h2 className="text-xl font-bold mb-4">Sales Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <p className="text-sm text-gray-500">Total Quantity Sold</p>
                <p className="text-2xl font-bold">{data.total_sales.total_quantity.toLocaleString()}</p>
            </div>
            <div>
                <p className="text-sm text-gray-500">Total Revenue</p>
                <p className="text-2xl font-bold">${data.total_sales.total_revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold mb-4">Sales History</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white">
            <thead className="bg-gray-100">
              <tr>
                <th className="py-2 px-4 text-left">Year</th>
                <th className="py-2 px-4 text-left">Week</th>
                <th className="py-2 px-4 text-left">Store</th>
                <th className="py-2 px-4 text-left">Quantity Sold</th>
                <th className="py-2 px-4 text-left">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {data.sales_history.map((sale, index) => (
                <tr key={index} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-4">{sale.report__year}</td>
                  <td className="py-2 px-4">{sale.report__week_number}</td>
                  <td className="py-2 px-4">{sale.report__store__name}</td>
                  <td className="py-2 px-4">{sale.quantity_sold.toLocaleString()}</td>
                  <td className="py-2 px-4">${parseFloat(sale.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
