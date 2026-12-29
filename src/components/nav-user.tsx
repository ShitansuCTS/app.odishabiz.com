"use client"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ChevronsUpDownIcon, ShieldPlus, BadgeCheckIcon, CreditCardIcon, BellIcon, LogOutIcon, Loader2 } from "lucide-react"

export function NavUser({
  user,
}: {
  user: {
    name: string
    email: string
    avatar: string
  }
}) {
  const { isMobile } = useSidebar()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      const response = await fetch("/api/v1/auth/logout", { method: "POST" })
      if (!response.ok) throw new Error("Logout failed")
      router.replace("/auth/cover/login")
      router.refresh()
    } catch {
      toast.error("Unable to log out. Please try again.")
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
  size="lg"
  className="
    px-2 bg-muted 
    data-[state=open]:bg-sidebar-accent 
    data-[state=open]:text-sidebar-accent-foreground
    
    group-data-[collapsible=icon]:justify-center
    group-data-[collapsible=icon]:px-0
  "
>
  {/* Avatar */}
  <Avatar className="h-10 w-10 rounded-lg group-data-[collapsible=icon]:mx-auto">
    <AvatarImage src={user.avatar} alt={user.name} />
    <AvatarFallback className="rounded-lg">CN</AvatarFallback>
  </Avatar>

  {/* Text (HIDE in mini sidebar) */}
  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
    <span className="truncate font-medium">{user.name}</span>
    <span className="truncate text-xs">{user.email}</span>
  </div>

  {/* Chevron (HIDE in mini sidebar) */}
  <ChevronsUpDownIcon className="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
</SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 p-3 rounded-xl shadow-xl"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal border-border rounded-xl border-1 mb-3 bg-muted/50">
              <div className="flex items-center gap-2 text-left text-sm p-2">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="truncate text-xs">{user.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="my-2"/>
            <DropdownMenuGroup>
              <DropdownMenuItem className="gap-2 h-9">
                <ShieldPlus className="!size-5" 
                />
                Upgrade to Pro
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="my-2"/>
            <DropdownMenuGroup>
              <DropdownMenuItem className="gap-2 h-9">
                <BadgeCheckIcon className="!size-5" 
                />
                Account
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 h-9">
                <CreditCardIcon className="!size-5" 
                />
                Billing
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 h-9">
                <BellIcon className="!size-5" 
                />
                Notifications
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="my-2"/>
            <DropdownMenuItem
              className="gap-2 h-9"
              onSelect={(event) => { event.preventDefault(); void handleLogout() }}
              disabled={loggingOut}
            >
              {loggingOut ? <Loader2 className="!size-5 animate-spin" /> : <LogOutIcon className="!size-5" />}
              {loggingOut ? "Signing out..." : "Log out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

