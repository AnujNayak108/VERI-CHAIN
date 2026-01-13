import React, { useState, useEffect } from 'react';

export default function GovernmentAnalysisDashboard() {
  const [analyticsData, setAnalyticsData] = useState({
    totalCertificates: 0,
    totalVerifications: 0,
    forgeryRate: 0,
    universityStats: [],
    geographicStats: [],
    timeSeriesData: [],
    topForgeryUniversities: [],
    topForgeryRegions: []
  });
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30d');
  const [selectedMetric, setSelectedMetric] = useState('forgery');

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange]);

  async function fetchAnalyticsData() {
    setLoading(true);
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    
    try {
      const response = await fetch(`${backendUrl}/api/analytics?range=${dateRange}`);
      const data = await response.json();
      setAnalyticsData(data);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      // Mock data for demonstration
      setAnalyticsData({
        totalCertificates: 15420,
        totalVerifications: 8934,
        forgeryRate: 12.3,
        universityStats: [
          { name: 'University of Technology', certificates: 2340, forgeries: 89, rate: 3.8 },
          { name: 'State University', certificates: 1890, forgeries: 156, rate: 8.2 },
          { name: 'Metropolitan College', certificates: 1456, forgeries: 234, rate: 16.1 },
          { name: 'National Institute', certificates: 2100, forgeries: 98, rate: 4.7 },
          { name: 'Regional University', certificates: 1234, forgeries: 189, rate: 15.3 }
        ],
        geographicStats: [
          { region: 'North Region', certificates: 4560, forgeries: 234, rate: 5.1 },
          { region: 'South Region', certificates: 3890, forgeries: 456, rate: 11.7 },
          { region: 'East Region', certificates: 3420, forgeries: 289, rate: 8.4 },
          { region: 'West Region', certificates: 3550, forgeries: 198, rate: 5.6 }
        ],
        timeSeriesData: [
          { date: '2024-01-01', certificates: 120, forgeries: 8 },
          { date: '2024-01-02', certificates: 145, forgeries: 12 },
          { date: '2024-01-03', certificates: 98, forgeries: 6 },
          { date: '2024-01-04', certificates: 167, forgeries: 15 },
          { date: '2024-01-05', certificates: 134, forgeries: 9 }
        ],
        topForgeryUniversities: [
          { name: 'Metropolitan College', forgeries: 234, rate: 16.1 },
          { name: 'Regional University', forgeries: 189, rate: 15.3 },
          { name: 'State University', forgeries: 156, rate: 8.2 }
        ],
        topForgeryRegions: [
          { region: 'South Region', forgeries: 456, rate: 11.7 },
          { region: 'East Region', forgeries: 289, rate: 8.4 },
          { region: 'North Region', forgeries: 234, rate: 5.1 }
        ]
      });
    } finally {
      setLoading(false);
    }
  }

  function StatCard({ title, value, subtitle, trend, color = "blue" }) {
    const colorClasses = {
      blue: "bg-blue-600",
      red: "bg-red-600", 
      green: "bg-green-600",
      yellow: "bg-yellow-600"
    };

    return (
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-sm">{title}</p>
            <p className="text-2xl font-bold text-white mt-1">{value}</p>
            {subtitle && <p className="text-slate-400 text-xs mt-1">{subtitle}</p>}
          </div>
          {trend && (
            <div className={`w-12 h-12 rounded-lg ${colorClasses[color]} flex items-center justify-center`}>
              <span className="text-white text-lg">{trend}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  function ChartCard({ title, children, className = "" }) {
    return (
      <div className={`bg-slate-900/60 border border-slate-800 rounded-xl p-6 ${className}`}>
        <h3 className="text-lg font-semibold text-white mb-4">{title}</h3>
        {children}
      </div>
    );
  }

  function BarChart({ data, xKey, yKey, color = "blue" }) {
    const maxValue = Math.max(...data.map(d => d[yKey]));
    const colorClasses = {
      blue: "bg-blue-500",
      red: "bg-red-500",
      green: "bg-green-500"
    };

    return (
      <div className="space-y-3">
        {data.map((item, index) => (
          <div key={index} className="flex items-center space-x-3">
            <div className="w-32 text-sm text-slate-300 truncate">{item[xKey]}</div>
            <div className="flex-1 bg-slate-800 rounded-full h-6 relative">
              <div 
                className={`h-6 rounded-full ${colorClasses[color]} flex items-center justify-end pr-2`}
                style={{ width: `${(item[yKey] / maxValue) * 100}%` }}
              >
                <span className="text-xs text-white font-medium">{item[yKey]}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  function LineChart({ data, xKey, yKey, color = "blue" }) {
    const maxValue = Math.max(...data.map(d => d[yKey]));
    const colorClasses = {
      blue: "stroke-blue-500",
      red: "stroke-red-500", 
      green: "stroke-green-500"
    };

    const points = data.map((item, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 100 - (item[yKey] / maxValue) * 100;
      return `${x},${y}`;
    }).join(' ');

    return (
      <div className="h-48">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
            className={`${colorClasses[color]} opacity-30`}
            points={points}
          />
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className={colorClasses[color]}
            points={points}
          />
          {data.map((item, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = 100 - (item[yKey] / maxValue) * 100;
            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r="1"
                className={`fill-current ${colorClasses[color]}`}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-white">Government Analysis Dashboard</h2>
          <p className="text-slate-400 mt-1">Comprehensive monitoring of academic credential verification and forgery patterns</p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-200"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Certificates"
          value={analyticsData.totalCertificates.toLocaleString()}
          subtitle="Registered in system"
          trend="📊"
          color="blue"
        />
        <StatCard
          title="Total Verifications"
          value={analyticsData.totalVerifications.toLocaleString()}
          subtitle="Documents checked"
          trend="🔍"
          color="green"
        />
        <StatCard
          title="Forgery Rate"
          value={`${analyticsData.forgeryRate}%`}
          subtitle="Detected forgeries"
          trend="⚠️"
          color="red"
        />
        <StatCard
          title="Risk Level"
          value={analyticsData.forgeryRate > 15 ? "HIGH" : analyticsData.forgeryRate > 8 ? "MEDIUM" : "LOW"}
          subtitle="Overall threat assessment"
          trend={analyticsData.forgeryRate > 15 ? "🚨" : analyticsData.forgeryRate > 8 ? "⚠️" : "✅"}
          color={analyticsData.forgeryRate > 15 ? "red" : analyticsData.forgeryRate > 8 ? "yellow" : "green"}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <ChartCard title="Forgery Rate by University">
          <BarChart 
            data={analyticsData.universityStats} 
            xKey="name" 
            yKey="rate" 
            color="red"
          />
        </ChartCard>

        <ChartCard title="Forgery Rate by Region">
          <BarChart 
            data={analyticsData.geographicStats} 
            xKey="region" 
            yKey="rate" 
            color="red"
          />
        </ChartCard>
      </div>

      {/* Time Series and Top Offenders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <ChartCard title="Verification Trends Over Time">
          <LineChart 
            data={analyticsData.timeSeriesData} 
            xKey="date" 
            yKey="forgeries" 
            color="red"
          />
        </ChartCard>

        <ChartCard title="Top Universities by Forgery Count">
          <div className="space-y-3">
            {analyticsData.topForgeryUniversities.map((uni, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                <div>
                  <p className="text-white font-medium">{uni.name}</p>
                  <p className="text-slate-400 text-sm">{uni.forgeries} forgeries detected</p>
                </div>
                <div className="text-right">
                  <p className="text-red-400 font-bold">{uni.rate}%</p>
                  <p className="text-slate-400 text-xs">forgery rate</p>
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* Detailed Analysis Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="University Performance Analysis">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-700">
                  <th className="pb-2">University</th>
                  <th className="pb-2">Certificates</th>
                  <th className="pb-2">Forgeries</th>
                  <th className="pb-2">Rate</th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.universityStats.map((uni, index) => (
                  <tr key={index} className="border-b border-slate-800">
                    <td className="py-2 text-white">{uni.name}</td>
                    <td className="py-2 text-slate-300">{uni.certificates.toLocaleString()}</td>
                    <td className="py-2 text-slate-300">{uni.forgeries}</td>
                    <td className="py-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        uni.rate > 10 ? 'bg-red-900/30 text-red-400' :
                        uni.rate > 5 ? 'bg-yellow-900/30 text-yellow-400' :
                        'bg-green-900/30 text-green-400'
                      }`}>
                        {uni.rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard title="Regional Analysis">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-700">
                  <th className="pb-2">Region</th>
                  <th className="pb-2">Certificates</th>
                  <th className="pb-2">Forgeries</th>
                  <th className="pb-2">Rate</th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.geographicStats.map((region, index) => (
                  <tr key={index} className="border-b border-slate-800">
                    <td className="py-2 text-white">{region.region}</td>
                    <td className="py-2 text-slate-300">{region.certificates.toLocaleString()}</td>
                    <td className="py-2 text-slate-300">{region.forgeries}</td>
                    <td className="py-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        region.rate > 10 ? 'bg-red-900/30 text-red-400' :
                        region.rate > 5 ? 'bg-yellow-900/30 text-yellow-400' :
                        'bg-green-900/30 text-green-400'
                      }`}>
                        {region.rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      </div>

      {/* Action Items */}
      <div className="mt-8 bg-slate-800/50 border border-slate-700 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Recommended Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-red-900/20 border border-red-800/50 rounded-lg p-4">
            <h4 className="text-red-400 font-semibold mb-2">High Priority</h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Investigate Metropolitan College (16.1% forgery rate)</li>
              <li>• Review South Region verification processes</li>
              <li>• Implement additional security measures</li>
            </ul>
          </div>
          <div className="bg-yellow-900/20 border border-yellow-800/50 rounded-lg p-4">
            <h4 className="text-yellow-400 font-semibold mb-2">Medium Priority</h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Monitor Regional University trends</li>
              <li>• Enhance East Region oversight</li>
              <li>• Conduct staff training programs</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}


