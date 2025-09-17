import { DashboardShell } from "@/app/components/dashboard-shell"

export default function CandidateDashboard() {
  return (
    <DashboardShell role="candidate">
      <h1 className="text-3xl font-bold mb-6">Candidate Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-gray-800 rounded-xl shadow">📊 Overview Card 1</div>
        <div className="p-6 bg-gray-800 rounded-xl shadow">📊 Overview Card 2</div>
        <div className="p-6 bg-gray-800 rounded-xl shadow">📊 Overview Card 3</div>
      </div>
    </DashboardShell>
  )
}
