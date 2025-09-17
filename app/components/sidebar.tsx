"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import {
  Home,
  User,
  Briefcase,
  FileText,
  Bell,
  ClipboardCheck,
  BarChart,
  Settings,
} from "lucide-react"

type SidebarItem = {
  name: string
  href: string
  icon: React.ElementType
}

interface SidebarProps {
  role: "candidate" | "recruiter"
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname()

  const candidateLinks: SidebarItem[] = [
    { name: "Home", href: "/candidate/dashboard", icon: Home },
    { name: "Profile", href: "/candidate/profile", icon: User },
    { name: "My Applications", href: "/candidate/applications", icon: Briefcase },
    { name: "ATS", href: "/candidate/ats", icon: FileText },
    { name: "Mock Interview", href: "/candidate/mock-interview", icon: BarChart },
    { name: "Notifications", href: "/candidate/notifications", icon: Bell },
  ]

  const recruiterLinks: SidebarItem[] = [
    { name: "Home", href: "/recruiter/dashboard", icon: Home },
    { name: "Create Job", href: "/recruiter/jobs", icon: ClipboardCheck },
    { name: "All Applicants", href: "/recruiter/applicants", icon: Briefcase },
    { name: "Job Applications", href: "/recruiter/job-applications", icon: FileText },
    { name: "Profile", href: "/recruiter/profile", icon: Settings },
  ]

  const links = role === "candidate" ? candidateLinks : recruiterLinks

  return (
    <motion.aside
      initial={{ x: -250 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.4 }}
      className="w-64 h-screen bg-gray-900 text-gray-100 shadow-xl flex flex-col"
    >
      <div className="px-6 py-4 text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600">
        {role === "candidate" ? "Candidate" : "Recruiter"}
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {links.map(({ name, href, icon: Icon }) => (
          <Link key={name} href={href}>
            <div
              className={cn(
                "flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-gray-800 transition",
                pathname === href ? "bg-gray-800 text-indigo-400" : "text-gray-300"
              )}
            >
              <Icon className="w-5 h-5" />
              <span>{name}</span>
            </div>
          </Link>
        ))}
      </nav>
    </motion.aside>
  )
}
