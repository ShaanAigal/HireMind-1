import { DashboardShell } from "@/app/components/dashboard-shell"

export default function RecruiterDashboard() {
  return (
    <DashboardShell role="recruiter">
      <h1 className="text-3xl font-bold mb-6">Recruiter Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-gray-800 rounded-xl shadow">📊 My Jobs</div>
        <div className="p-6 bg-gray-800 rounded-xl shadow">📊 Total Applications</div>
        <div className="p-6 bg-gray-800 rounded-xl shadow">📊 Recent Applications</div>
      </div>
    </DashboardShell>
  )
}
