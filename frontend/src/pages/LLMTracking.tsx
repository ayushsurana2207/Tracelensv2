import { useEffect, useState } from "react";
import { fetchTraces, fetchModelsSummary, fetchTimeSeries, Trace, ModelSummary } from "../lib/api";
import TracesTable from "../components/TracesTable";
import MockDataToggle from "../components/MockDataToggle";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, Legend, LabelList } from "recharts";
import { 
  mockTraces, 
  mockModelsSummary, 
  mockTimeSeriesData 
} from "../lib/mockData";

export default function LLMTracking() {
  const [traces, setTraces] = useState<Trace[]>([]);
  const [modelsSummary, setModelsSummary] = useState<ModelSummary[]>([]);
  const [latencyTimeSeries, setLatencyTimeSeries] = useState<any[]>([]);
  const [tokenTimeSeries, setTokenTimeSeries] = useState<any[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>("all");
  const [selectedProvider, setSelectedProvider] = useState<string>("all");
  const [timeRange, setTimeRange] = useState<number>(24);
  const [useMockData, setUseMockData] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        if (useMockData) {
          // Use mock data
          setTraces(mockTraces);
          setModelsSummary(mockModelsSummary);
          
          // Format mock time series data
          setLatencyTimeSeries(mockTimeSeriesData.latency_ms.map(dp => ({
            name: new Date(dp.timestamp).toLocaleTimeString(),
            latency: dp.value
          })));
          
          setTokenTimeSeries(mockTimeSeriesData.tokens.map(dp => ({
            name: new Date(dp.timestamp).toLocaleTimeString(),
            tokens: dp.value
          })));
        } else {
          // Use real API data
          const [tracesData, modelsData, latencyData, tokenData] = await Promise.all([
            fetchTraces({ limit: 100 }),
            fetchModelsSummary(),
            fetchTimeSeries("latency_ms", timeRange, "avg"),
            fetchTimeSeries("tokens", timeRange, "sum")
          ]);
          
          setTraces(tracesData);
          setModelsSummary(modelsData);
          
          // Format time series data
          setLatencyTimeSeries(latencyData.data_points.map(dp => ({
            name: new Date(dp.timestamp).toLocaleTimeString(),
            latency: dp.value
          })));
          
          setTokenTimeSeries(tokenData.data_points.map(dp => ({
            name: new Date(dp.timestamp).toLocaleTimeString(),
            tokens: dp.value
          })));
        }
      } catch (error) {
        console.error("Failed to load LLM tracking data:", error);
      }
    };

    loadData();
  }, [timeRange, useMockData]);

  // Filter traces based on selected filters
  const filteredTraces = traces.filter(trace => {
    const modelMatch = selectedModel === "all" || trace.model === selectedModel;
    const providerMatch = selectedProvider === "all" || trace.provider === selectedProvider;
    return modelMatch && providerMatch;
  });

  // Prepare data for charts
  const byModel = modelsSummary.map(model => ({
    name: model.model,
    requests: model.total_requests,
    avgLatency: model.avg_latency_ms,
    totalTokens: model.total_tokens,
    totalCost: model.total_cost_usd,
    successRate: model.success_rate_pct,
    provider: model.provider
  }));

  const byProvider = modelsSummary.reduce((acc: any, model) => {
    const key = model.provider;
    if (!acc[key]) {
      acc[key] = {
        name: key,
        requests: 0,
        totalCost: 0,
        totalTokens: 0,
        avgLatency: 0,
        successRate: 0,
        count: 0
      };
    }
    acc[key].requests += model.total_requests;
    acc[key].totalCost += model.total_cost_usd;
    acc[key].totalTokens += model.total_tokens;
    acc[key].avgLatency += model.avg_latency_ms;
    acc[key].successRate += model.success_rate_pct;
    acc[key].count += 1;
    return acc;
  }, {});

  const providerData = Object.values(byProvider).map((provider: any) => ({
    ...provider,
    avgLatency: provider.avgLatency / provider.count,
    successRate: provider.successRate / provider.count
  }));

  // Cost distribution by model - for pie chart
  const getModelColor = (modelName: string, provider: string) => {
    // Specific colors for different models
    if (modelName.includes('gpt-4-turbo')) return '#14b8a6'; // teal
    if (modelName.includes('gpt-4') && !modelName.includes('turbo')) return '#10b981'; // green
    if (modelName.includes('claude-3-sonnet')) return '#3b82f6'; // blue
    if (modelName.includes('claude-3-haiku')) return '#60a5fa'; // light blue
    if (provider === 'openai') return '#10b981'; // green
    if (provider === 'anthropic') return '#3b82f6'; // blue
    return '#f59e0b'; // orange for others (like gemini-pro)
  };

  const costData = modelsSummary
    .filter(model => model.total_cost_usd > 0) // Only include models with cost
    .map(model => ({
      name: model.model.length > 10 ? model.model.substring(0, 10) + '...' : model.model,
      fullName: model.model,
      value: model.total_cost_usd,
      color: getModelColor(model.model, model.provider)
    }));

  // Get unique models and providers for filters
  const uniqueModels = Array.from(new Set(traces.map(t => t.model)));
  const uniqueProviders = Array.from(new Set(traces.map(t => t.provider)));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-semibold tracking-tight">LLM Tracking</h2>
        
        {/* Filters */}
        <div className="flex items-center gap-4">
          <MockDataToggle onToggle={setUseMockData} useMockData={useMockData} />
          <select 
            value={timeRange} 
            onChange={(e) => setTimeRange(Number(e.target.value))}
            className="px-3 py-2 rounded-lg bg-slate-800/60 border border-white/10 text-slate-200 text-sm"
          >
            <option value={1} className="bg-slate-800 text-slate-200">Last Hour</option>
            <option value={24} className="bg-slate-800 text-slate-200">Last 24 Hours</option>
            <option value={168} className="bg-slate-800 text-slate-200">Last Week</option>
          </select>
          
          <select 
            value={selectedModel} 
            onChange={(e) => setSelectedModel(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-800/60 border border-white/10 text-slate-200 text-sm"
          >
            <option value="all" className="bg-slate-800 text-slate-200">All Models</option>
            {uniqueModels.map(model => (
              <option key={model} value={model} className="bg-slate-800 text-slate-200">{model}</option>
            ))}
          </select>
          
          <select 
            value={selectedProvider} 
            onChange={(e) => setSelectedProvider(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-800/60 border border-white/10 text-slate-200 text-sm"
          >
            <option value="all" className="bg-slate-800 text-slate-200">All Providers</option>
            {uniqueProviders.map(provider => (
              <option key={provider} value={provider} className="bg-slate-800 text-slate-200">{provider}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <div className="text-sm text-slate-400">Total Requests</div>
          <div className="text-2xl font-semibold">{filteredTraces.length}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-400">Avg Latency</div>
          <div className="text-2xl font-semibold">
            {filteredTraces.length > 0 ? Math.round(filteredTraces.reduce((sum, t) => sum + t.latency_ms, 0) / filteredTraces.length) : 0}ms
          </div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-400">Total Tokens</div>
          <div className="text-2xl font-semibold">
            {filteredTraces.reduce((sum, t) => sum + t.tokens, 0).toLocaleString()}
          </div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-400">Total Cost</div>
          <div className="text-2xl font-semibold">
            ${filteredTraces.reduce((sum, t) => sum + t.cost_usd, 0).toFixed(2)}
          </div>
        </div>
      </div>

      {/* Time Series Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="text-sm text-slate-300 mb-4">Latency Over Time</div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={latencyTimeSeries} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" label={{ value: 'Latency (ms)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#9ca3af' } }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }} 
                />
                <Legend wrapperStyle={{ color: '#9ca3af' }} />
                <Line 
                  type="monotone" 
                  dataKey="latency" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#3b82f6' }}
                  name="Latency (ms)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="text-sm text-slate-300 mb-4">Token Usage Over Time</div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={tokenTimeSeries} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" label={{ value: 'Tokens', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#9ca3af' } }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px'
                  }} 
                />
                <Legend wrapperStyle={{ color: '#9ca3af' }} />
                <Line 
                  type="monotone" 
                  dataKey="tokens" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#10b981' }}
                  name="Token Usage"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Model and Provider Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Model Performance */}
        <div className="card lg:col-span-2">
          <div className="text-sm text-slate-300 mb-4">Model Performance Comparison</div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byModel} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" label={{ value: 'Latency (ms)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#9ca3af' } }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: 'none',
                    borderRadius: '8px'
                  }} 
                />
                <Legend wrapperStyle={{ color: '#9ca3af' }} />
                <Bar dataKey="avgLatency" fill="#3b82f6" name="Avg Latency (ms)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Cost Distribution */}
        <div className="card">
          <div className="text-sm text-slate-300 mb-4">Cost Distribution</div>
          {costData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={costData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={(entry) => `${entry.fullName || entry.name}: $${entry.value.toFixed(2)}`}
                    labelLine={{ stroke: '#9ca3af', strokeWidth: 1 }}
                  >
                    {costData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1f2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#e2e8f0'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 w-full flex items-center justify-center text-slate-400">
              No cost data available
            </div>
          )}
        </div>
      </div>

      {/* Provider Analysis */}
      <div className="card">
        <div className="text-sm text-slate-300 mb-4">Provider Analysis</div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={providerData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" label={{ value: 'Requests', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#9ca3af' } }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: 'none',
                  borderRadius: '8px'
                }} 
              />
              <Legend wrapperStyle={{ color: '#9ca3af' }} />
              <Bar dataKey="requests" fill="#8b5cf6" name="Total Requests" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Model Summary Table */}
      <div className="card">
        <div className="text-sm text-slate-300 mb-4">Model Summary</div>
        <div className="overflow-x-auto">
          <table className="table w-full">
            <thead>
              <tr>
                <th>Model</th>
                <th>Provider</th>
                <th>Requests</th>
                <th>Avg Latency</th>
                <th>Total Tokens</th>
                <th>Total Cost</th>
                <th>Success Rate</th>
              </tr>
            </thead>
            <tbody>
              {modelsSummary.map(model => (
                <tr key={`${model.model}-${model.provider}`}>
                  <td className="font-medium">{model.model}</td>
                  <td className="text-slate-400">{model.provider}</td>
                  <td>{model.total_requests}</td>
                  <td>{Math.round(model.avg_latency_ms)}ms</td>
                  <td>{model.total_tokens.toLocaleString()}</td>
                  <td>${model.total_cost_usd.toFixed(2)}</td>
                  <td>
                    <span className={`badge ${model.success_rate_pct >= 95 ? 'status-success' : model.success_rate_pct >= 90 ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/20' : 'status-failure'}`}>
                      {model.success_rate_pct.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <TracesTable data={filteredTraces.slice(0, 20)} />
    </div>
  );
}
