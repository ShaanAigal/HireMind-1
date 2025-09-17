"use client"

import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { DashboardShell } from "@/app/components/dashboard-shell"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"

const recruiterSchema = z.object({
  companyName: z.string().min(2, "Company name is required"),
  email: z.string().email("Invalid email"),
  description: z.string().optional(),
  website: z.string().url("Invalid URL").optional(),
})

type RecruiterForm = z.infer<typeof recruiterSchema>

export default function RecruiterProfile() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RecruiterForm>({
    resolver: zodResolver(recruiterSchema),
    defaultValues: {
      companyName: "",
      email: "",
      description: "",
      website: "",
    },
  })

  const onSubmit = (data: RecruiterForm) => {
    console.log("Recruiter Profile Data:", data)
    alert("Recruiter profile saved ✅")
  }

  return (
    <DashboardShell role="recruiter">
      <h1 className="text-3xl font-bold mb-6">Recruiter Profile</h1>

      <Card className="bg-gray-900 border-gray-700 text-gray-100">
        <CardHeader>
          <CardTitle>Company Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm mb-1">Company Name</label>
              <Input {...register("companyName")} className="bg-gray-800" />
              {errors.companyName && <p className="text-red-400 text-sm">{errors.companyName.message}</p>}
            </div>

            <div>
              <label className="block text-sm mb-1">Email</label>
              <Input {...register("email")} type="email" className="bg-gray-800" />
              {errors.email && <p className="text-red-400 text-sm">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm mb-1">Company Description</label>
              <Textarea {...register("description")} className="bg-gray-800" rows={3} />
            </div>

            <div>
              <label className="block text-sm mb-1">Website</label>
              <Input {...register("website")} className="bg-gray-800" />
              {errors.website && <p className="text-red-400 text-sm">{errors.website.message}</p>}
            </div>

            <Button type="submit" className="bg-purple-600 hover:bg-purple-500">
              Save Profile
            </Button>
          </form>
        </CardContent>
      </Card>
    </DashboardShell>
  )
}
