import { useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { Heatmap, Waterfall, PageHeader, ChartCard, DonutChart, RadialGauge, GaugeScale, UTILIZATION_BANDS, EmptyState } from "../components/DesignSystem";

export default function WhatIfSimulator() {
  const [running, setRunning] = useState(false);
  const [experiment, setExperiment] = useState<any>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [config, setConfig] = useState({
    name: "Network stress test",
    scenario: "network_congestion",
    node_count: 3,
    task_count: 20,
    cpu_utilization: 50,
    memory_utilization: 50,
    network_latency_ms: 20,
    bandwidth_mbps: 1000,
    traffic_intensity: 1,
    simulation_duration: 30,
    failed_node_ids: [],
    add_node: false,
  });

  async function start(event: React.FormEvent) {
    event.preventDefault();
    if (running) return;
    setRunning(true);
    setError("");
    setMessage("");
    try {
      const payload = { ...config, add_node: config.scenario === "add_node" };
      const { data } = await api.post("/api/simulator/start", payload);
      setExperiment(data);
      setMessage(`Simulation #${data.id} completed and saved.`);
    } catch (reason) {
      setError(apiErrorMessage(reason, "The simulation could not be completed."));
    } finally {
      setRunning(false);
    }
  }

  async function reset() {
    if (!experiment || running) return;
    setRunning(true);
    setError("");
    setMessage("");
    try {
      const { data } = await api.post(`/api/simulator/${experiment.id}/reset`);
      setExperiment({ ...experiment, ...data });
      setMessage(`Simulation #${data.id} reset and rerun.`);
    } catch (reason) {
      setError(apiErrorMessage(reason, "The simulation could not be reset."));
    } finally {
      setRunning(false);
    }
  }

  const result = experiment?.results;
  const chart = result ? [
    { name: "Allocated", value: Number(result.allocated_tasks) || 0, color: "#4D8A68" },
    { name: "Waiting", value: Number(result.waiting_tasks) || 0, color: "#F5B8D5" },
    { name: "Failed", value: Number(result.failed_allocations) || 0, color: "#B42332" },
  ].filter((item) => item.value > 0) : [];

  return (
    <>
      <PageHeader title="What-If Network Simulator" description="Isolated scenario testing; live records are never modified"/>
      {error && <div className="alert error" role="alert">{error}</div>}
      {message && <div className="alert success" role="status">{message}</div>}
      <form className="card form-grid" onSubmit={start}>
        <label>Experiment name<input value={config.name} maxLength={150} required onChange={(event) => setConfig({ ...config, name: event.target.value })}/></label>
        <label>Scenario<select value={config.scenario} onChange={(event) => setConfig({ ...config, scenario: event.target.value })}>
          <option value="node_failure">Node failure</option><option value="high_cpu">High CPU</option>
          <option value="memory_overload">Memory overload</option><option value="network_congestion">Network congestion</option>
          <option value="increased_traffic">Increased traffic</option><option value="add_node">Add edge node</option>
          <option value="multiple_failures">Multiple failures</option>
        </select></label>
        <label>Edge nodes<input type="number" min="1" max="50" value={config.node_count} onChange={(event) => setConfig({ ...config, node_count: Number(event.target.value) })}/></label>
        <label>Tasks<input type="number" min="1" max="500" value={config.task_count} onChange={(event) => setConfig({ ...config, task_count: Number(event.target.value) })}/></label>
        <label>Baseline CPU utilization (%)<input type="number" min="0" max="100" value={config.cpu_utilization} onChange={(event) => setConfig({ ...config, cpu_utilization: Number(event.target.value) })}/></label>
        <label>Baseline memory utilization (%)<input type="number" min="0" max="100" value={config.memory_utilization} onChange={(event) => setConfig({ ...config, memory_utilization: Number(event.target.value) })}/></label>
        <label>Baseline network latency (ms)<input type="number" min="1" max="2000" value={config.network_latency_ms} onChange={(event) => setConfig({ ...config, network_latency_ms: Number(event.target.value) })}/></label>
        <label>Bandwidth (Mbps)<input type="number" min="1" max="100000" value={config.bandwidth_mbps} onChange={(event) => setConfig({ ...config, bandwidth_mbps: Number(event.target.value) })}/></label>
        <label>Traffic intensity (x)<input type="number" min="0.1" max="10" step="0.1" value={config.traffic_intensity} onChange={(event) => setConfig({ ...config, traffic_intensity: Number(event.target.value) })}/></label>
        <div className="form-actions">
          <button className="primary" type="submit" disabled={running}>{running ? "Running..." : "Start simulation"}</button>
          <button className="secondary" type="button" onClick={reset} disabled={running || !experiment}>Reset and rerun</button>
        </div>
      </form>
      {experiment && <div className="page-status">Experiment #{experiment.id} · {experiment.status}</div>}
      {result && <>
        <div className="stats">
          {[["Allocated", result.allocated_tasks], ["Waiting", result.waiting_tasks], ["Failed", result.failed_allocations], ["Average latency", `${result.average_latency} ms`], ["CPU", `${result.average_cpu}%`], ["Memory", `${result.average_memory}%`]].map(([label, value]) => <div className="stat card" key={label as string}><div><span>{label}</span><strong>{value}</strong></div></div>)}
        </div>
        <div className="chart-grid chart-grid-2">
          <ChartCard title="Before and after resource gauges" subtitle="CPU and memory utilization · percent of capacity">
            <div className="gauge-grid">
              <RadialGauge label="CPU · initial" value={Number(result.initial.cpu_utilization) || 0} showScale={false}/>
              <RadialGauge label="CPU · modified" value={Number(result.modified.cpu_utilization) || 0} showScale={false}/>
              <RadialGauge label="Memory · initial" value={Number(result.initial.memory_utilization) || 0} showScale={false}/>
              <RadialGauge label="Memory · modified" value={Number(result.modified.memory_utilization) || 0} showScale={false}/>
            </div>
            <GaugeScale bands={UTILIZATION_BANDS}/>
          </ChartCard>
          <ChartCard title="Task outcomes" subtitle="Scenario task counts by result">
            {chart.length === 0 ? <EmptyState title="No task outcomes" description="No task results were recorded for this scenario."/> : <DonutChart data={chart} totalLabel="Tasks"/>}
          </ChartCard>
          <ChartCard title="Resource comparison" subtitle="Initial, modified and average scenario values">
            <Heatmap rows={[
              { label: "CPU", unit: "%", values: [result.initial.cpu_utilization, result.modified.cpu_utilization, result.average_cpu] },
              { label: "Memory", unit: "%", values: [result.initial.memory_utilization, result.modified.memory_utilization, result.average_memory] },
              { label: "Latency", unit: " ms", values: [result.initial.latency_ms, result.modified.latency_ms, result.average_latency] },
            ]} columns={["Initial", "Modified", "Average"]}/>
          </ChartCard>
          <ChartCard title="Task outcome volume" subtitle="Count comparison · tasks">
            <Waterfall unit=" tasks" items={[
              { label: "Total", value: chart.reduce((sum, item) => sum + item.value, 0) },
              { label: "Allocated", value: Number(result.allocated_tasks) || 0 },
              { label: "Waiting", value: Number(result.waiting_tasks) || 0 },
              { label: "Failed", value: Number(result.failed_allocations) || 0 },
            ]}/>
          </ChartCard>
        </div>
      </>}
    </>
  );
}
