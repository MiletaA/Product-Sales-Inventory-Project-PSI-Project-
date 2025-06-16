'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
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

interface Report {
  id: number;
  year: number;
  week_number: number;
  total_revenue: number | string;
  total_quantity_sold: number | string;
}

interface StoreDetailData {
  store: {
    id: number;
    name: string;
    company_name: string;
  };
  reports: Report[];
}

const ReportSelector = ({ reports }: { reports: Report[] }) => {
  const router = useRouter();
  const [selectedReports, setSelectedReports] = useState<number[]>([]);

  const handleCheckboxChange = (reportId: number) => {
    setSelectedReports(prev => {
      if (prev.includes(reportId)) {
        return prev.filter(id => id !== reportId);
      } else {
        return prev.length < 2 ? [...prev, reportId] : prev;
      }
    });
  };

  const handleCompareClick = () => {
    if (selectedReports.length === 2) {
      // Sort to ensure the URL is consistent, older report first
      const sortedReports = [...selectedReports].sort((a, b) => a - b);
      router.push(`/comparison/${sortedReports[0]}/${sortedReports[1]}`);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Weekly Reports</h2>
        <button 
          onClick={handleCompareClick}
          disabled={selectedReports.length !== 2}
          className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          Compare Selected ({selectedReports.length}/2)
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-50">
            <tr>
              <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Select</th>
              <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Year</th>
              <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Week</th>
              <th className="py-3 px-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Revenue</th>
              <th className="py-3 px-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Items Sold</th>
              <th className="py-3 px-4 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {reports.map((report) => (
              <tr key={report.id} className={`hover:bg-gray-50 ${selectedReports.includes(report.id) ? 'bg-blue-50' : ''}`}>
                <td className="py-3 px-4">
                  <input 
                    type="checkbox" 
                    className="h-5 w-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                    checked={selectedReports.includes(report.id)}
                    onChange={() => handleCheckboxChange(report.id)}
                    disabled={selectedReports.length >= 2 && !selectedReports.includes(report.id)}
                  />
                </td>
                <td className="py-3 px-4 text-sm text-gray-700">{report.year}</td>
                <td className="py-3 px-4 text-sm text-gray-700">{report.week_number}</td>
                <td className="py-3 px-4 text-right text-sm text-green-600 font-semibold">${report.total_revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td className="py-3 px-4 text-right text-sm text-gray-700">{report.total_quantity_sold.toLocaleString()}</td>
                <td className="py-3 px-4 text-center">
                  <Link href={`/report/${report.id}`} className="text-blue-600 hover:underline">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default function StoreDetail() {
  const params = useParams();
  const storeId = params.storeId as string;
  const [data, setData] = useState<StoreDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!storeId) return;

    const fetchData = async () => {
      try {
        const response = await fetch(`/api/store/${storeId}`);
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const result: StoreDetailData = await response.json();
        // Sort reports by year and week number for display
        result.reports.sort((a, b) => {
          if (a.year !== b.year) return b.year - a.year;
          return b.week_number - a.week_number;
        });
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
  }, [storeId]);

  const { totalRevenue, totalQuantity, reportCount } = useMemo(() => {
    if (!data) return { totalRevenue: 0, totalQuantity: 0, reportCount: 0 };
    const revenueSum = data.reports.reduce((acc, r) => acc + parseFloat(r.total_revenue.toString()), 0);
    const roundedRevenue = parseFloat(revenueSum.toFixed(2));
    const quantity = data.reports.reduce((acc, r) => acc + Number(r.total_quantity_sold), 0);
    return { totalRevenue: roundedRevenue, totalQuantity: quantity, reportCount: data.reports.length };
  }, [data]);

  if (loading) return <div className="flex justify-center items-center h-screen"><p className="text-2xl text-gray-500">Loading...</p></div>;
  if (error) return <div className="flex justify-center items-center h-screen"><p className="text-2xl text-red-500">Error: {error}</p></div>;
  if (!data) return <div className="flex justify-center items-center h-screen"><p className="text-2xl text-gray-500">No data found for this store.</p></div>;

  const chartData = {
    labels: [...data.reports].reverse().map(report => `W${report.week_number} '${String(report.year).slice(-2)}`),
    datasets: [
      {
        label: 'Total Revenue',
        data: [...data.reports].reverse().map(report => Number(report.total_revenue)),
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        yAxisID: 'y',
        tension: 0.1
      },
      {
        label: 'Total Quantity Sold',
        data: [...data.reports].reverse().map(report => Number(report.total_quantity_sold)),
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        yAxisID: 'y1',
        tension: 0.1
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    interaction: { mode: 'index' as const, intersect: false },
    stacked: false,
    plugins: {
      legend: { position: 'top' as const },
      title: { display: true, text: 'Weekly Performance', font: { size: 18 } },
    },
    scales: {
      y: { type: 'linear' as const, display: true, position: 'left' as const, title: { display: true, text: 'Revenue ($)' } },
      y1: { type: 'linear' as const, display: true, position: 'right' as const, title: { display: true, text: 'Items Sold' }, grid: { drawOnChartArea: false } },
    },
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <h1 className="text-3xl font-bold text-gray-800">{data.store.name}</h1>
      <p className="text-lg text-gray-600 mb-6">{data.store.company_name}</p>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-500">All-Time Revenue</h3>
          <p className="text-4xl font-bold text-gray-800">${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-500">All-Time Items Sold</h3>
          <p className="text-4xl font-bold text-gray-800">{totalQuantity.toLocaleString()}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-500">Total Weeks Reported</h3>
          <p className="text-4xl font-bold text-gray-800">{reportCount}</p>
        </div>
      </div>

      {/* Performance Chart */}
      <div className="mb-8 bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold mb-4 text-gray-800">Performance Trend</h2>
        <Line options={chartOptions} data={chartData} />
      </div>

      {/* Report Selector */}
      <ReportSelector reports={data.reports} />
    </div>
  );
}
