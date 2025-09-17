"use client"

import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { DashboardShell } from "@/app/components/dashboard-shell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"

const profileSchema = z.object({
  fullName: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email"),
  education: z.string().min(2, "Education details required"),
  projects: z.string().optional(),
  workExperience: z.string().optional(),
})

type ProfileForm = z.infer<typeof profileSchema>

export default function CandidateProfile() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: "",
      email: "",
      education: "",
      projects: "",
      workExperience: "",
    },
  })

  const onSubmit = (data: ProfileForm) => {
    console.log("Candidate Profile Data:", data)
    alert("Profile saved successfully ✅")
  }

  return (
    <DashboardShell role="candidate">
      <h1 className="text-3xl font-bold mb-6">My Profile</h1>

      <Card className="bg-gray-900 border-gray-700 text-gray-100">
        <CardHeader>
          <CardTitle>Personal Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm mb-1">Full Name</label>
              <Input {...register("fullName")} className="bg-gray-800" />
              {errors.fullName && <p className="text-red-400 text-sm">{errors.fullName.message}</p>}
            </div>

            <div>
              <label className="block text-sm mb-1">Email</label>
              <Input {...register("email")} type="email" className="bg-gray-800" />
              {errors.email && <p className="text-red-400 text-sm">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm mb-1">Education</label>
              <Textarea {...register("education")} className="bg-gray-800" rows={3} />
              {errors.education && <p className="text-red-400 text-sm">{errors.education.message}</p>}
            </div>

            <div>
              <label className="block text-sm mb-1">Projects</label>
              <Textarea {...register("projects")} className="bg-gray-800" rows={3} />
            </div>

            <div>
              <label className="block text-sm mb-1">Work Experience</label>
              <Textarea {...register("workExperience")} className="bg-gray-800" rows={3} />
            </div>

            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-500">
              Save Profile
            </Button>
          </form>
        </CardContent>
      </Card>
    </DashboardShell>
  )
}
