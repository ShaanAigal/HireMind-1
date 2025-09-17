"use client"

import { ReactNode } from "react"
import { Sidebar } from "./sidebar"

interface DashboardShellProps {
  role: "candidate" | "recruiter"
  children: ReactNode
}

export function DashboardShell({ role, children }: DashboardShellProps) {
  return (
    <div className="flex min-h-screen bg-gray-950 text-gray-100">
      <Sidebar role={role} />
      <main className="flex-1 p-6">{children}</main>
    </div>
  )
}
