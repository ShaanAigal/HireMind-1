"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gradient-to-br from-gray-900 via-black to-gray-950 text-gray-100">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="text-center max-w-2xl px-6"
      >
        <h1 className="text-5xl font-extrabold mb-6 bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
          HireMind
        </h1>
        <p className="text-lg text-gray-400 mb-10">
          AI-powered interview and performance evaluation platform to 
          modernize technical hiring. 
          <br />
          Streamline your recruitment process with intelligent, voice-driven assessments.
        </p>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/register">
            <Button size="lg" className="rounded-2xl px-8 bg-indigo-600 hover:bg-indigo-500 text-white">
              Get Started
            </Button>
          </Link>

          <Link href="/candidate/dashboard">
            <Button
              size="lg"
              variant="outline"
              className="rounded-2xl px-8 border-indigo-500 text-indigo-400 hover:bg-indigo-950"
            >
              Candidate Login
            </Button>
          </Link>

          <Link href="/recruiter/dashboard">
            <Button
              size="lg"
              variant="outline"
              className="rounded-2xl px-8 border-purple-500 text-purple-400 hover:bg-purple-950"
            >
              Recruiter Login
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
