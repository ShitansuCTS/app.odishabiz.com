import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { verifyAuthToken } from "@/lib/auth"
import { TooltipProvider } from "@/components/ui/tooltip"
import AdminLayout from "@/components/layout/admin-layout"
import { Toaster } from "sonner"
import ThemeCustomizer from "@/components/theme-customizer"

export default async function LayoutPages({
  children,
}: {
  children: React.ReactNode
}) {
  const token = (await cookies()).get("token")?.value
  if (!verifyAuthToken(token)) redirect("/auth/cover/login")

  return (
    <TooltipProvider delayDuration={0}>
      <AdminLayout>
        {children}
        <Toaster position="top-right" richColors closeButton />
        <ThemeCustomizer />
      </AdminLayout>
    </TooltipProvider>
  )
}
