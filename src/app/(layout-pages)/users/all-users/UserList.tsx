"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowDownRight, ArrowUpRight, Box, Hash, LogOutIcon, MoreVertical, Search, SettingsIcon, ShoppingBag, UserIcon, Users, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type UserRecord = {
  _id: string
  name: string
  email: string
  role: string
  listingCount: number
  createdAt: string
  updatedAt?: string
}
const PAGE_SIZE = 5
const roleBadgeClass: Record<string, string> = {
  admin: "bg-purple-100 text-purple-700 border-purple-500/30 dark:bg-purple-500/20 dark:text-purple-300",
  user: "bg-blue-100 text-blue-700 border-blue-500/30 dark:bg-blue-500/20 dark:text-blue-300",
}
function formatDate(value?: string) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
}
function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? "'" + value : value
  return '"' + safe.replaceAll('"', '""') + '"'
}

export default function UserList() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string[]>([])
  const [users, setUsers] = useState<UserRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [viewUser, setViewUser] = useState<UserRecord | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    async function loadUsers() {
      setLoading(true)
      setError("")
      try {
        const response = await fetch("/api/v1/user/all-users", { cache: "no-store", credentials: "same-origin", signal: controller.signal })
        const result = await response.json().catch(() => ({}))
        if (!response.ok || !result.success) throw new Error(result.message || "Could not load users.")
        setUsers(Array.isArray(result.users) ? result.users : [])
        setSelected([])
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return
        const message = cause instanceof Error ? cause.message : "Could not load users."
        setError(message)
        setUsers([])
        toast.error(message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void loadUsers()
    return () => controller.abort()
  }, [])

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return users.filter((user) =>
      (!query || [user.name, user.email, user.role].join(" ").toLowerCase().includes(query))
      && (statusFilter === "all" || statusFilter === "active")
    )
  }, [search, statusFilter, users])
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE))
  const paginatedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const pageIds = paginatedUsers.map((user) => user._id)
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id))
  const selectedUsers = users.filter((user) => selected.includes(user._id))
  useEffect(() => setPage((current) => Math.min(current, totalPages)), [totalPages])

  const toggleAll = (checked: boolean) => setSelected((current) => checked
    ? [...new Set([...current, ...pageIds])]
    : current.filter((id) => !pageIds.includes(id)))
  const toggleOne = (id: string) => setSelected((current) => current.includes(id)
    ? current.filter((item) => item !== id)
    : [...current, id])
  const exportToCSV = (rows: UserRecord[]) => {
    const headers = ["Name", "Email", "Role", "Total Listings", "Status", "Join Date"]
    const csv = [headers, ...rows.map((user) => [user.name, user.email, user.role, String(user.listingCount ?? 0), "Active", formatDate(user.createdAt)])]
      .map((row) => row.map((value) => csvCell(String(value))).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "users.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  const adminCount = users.filter((user) => user.role?.toLowerCase() === "admin").length
  const regularCount = users.filter((user) => user.role?.toLowerCase() === "user").length
  const listingTotal = users.reduce((sum, user) => sum + (Number(user.listingCount) || 0), 0)
  const unavailable = (action: string) => toast.info(action + " is not available from the current Users API.")

  return (
    <div className="space-y-6">
      {/* KPI CARDS */}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Users" value={users.length.toLocaleString()} trend="Registered accounts" icon={<ShoppingBag />} positive />
        <StatCard title="Admin Users" value={adminCount.toLocaleString()} trend="Administrator accounts" icon={<Wallet />} positive />
        <StatCard title="Standard Users" value={regularCount.toLocaleString()} trend="Regular accounts" icon={<Users />} positive />
        <StatCard title="Total Listings" value={listingTotal.toLocaleString()} trend="Across all users" icon={<Box />} positive />
      </div>

      {/* USER LIST */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b py-4 flex-wrap gap-3">
          <div><CardTitle className="text-lg mb-0">Users List</CardTitle><CardDescription>Registered users</CardDescription></div>
          <div className="relative mb-0 max-w-lg w-[280px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search users..." className="pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-6">
          {selected.length > 0 && (
            <div className="mb-4 flex items-center justify-between rounded-lg border bg-muted/40 px-4 py-2">
              <p className="text-sm text-muted-foreground">{selected.length} selected</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => exportToCSV(selectedUsers)}>Export</Button>
                <Button size="sm" variant="destructive" onClick={() => unavailable("Bulk delete")}>Delete</Button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 justify-between items-center">
            <div className="flex gap-3 flex-wrap">
              <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value); setPage(1) }}>
                <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
                <SelectContent><SelectItem value="all">All Statuses</SelectItem><SelectItem value="active">Active</SelectItem></SelectContent>
              </Select>
            </div>
            <Button size="sm" onClick={() => unavailable("Create user")}><Hash className="mr-1 h-5 w-5" />Create User</Button>
          </div>

          <div className="relative w-full overflow-x-auto">
            <Table className="min-w-[900px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10"><Checkbox checked={allSelected} onCheckedChange={(value) => toggleAll(Boolean(value))} disabled={loading || paginatedUsers.length === 0} /></TableHead>
                  <TableHead>Customer</TableHead><TableHead>Role</TableHead><TableHead>Email</TableHead>
                  <TableHead>Total Listings</TableHead><TableHead>Status</TableHead><TableHead>Join Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">Loading users...</TableCell></TableRow>
                ) : error ? (
                  <TableRow><TableCell colSpan={8} className="py-8 text-center text-destructive">{error}</TableCell></TableRow>
                ) : paginatedUsers.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">No users found.</TableCell></TableRow>
                ) : paginatedUsers.map((user) => {
                  const role = user.role?.toLowerCase() || "user"
                  return (
                    <TableRow key={user._id}>
                      <TableCell><Checkbox checked={selected.includes(user._id)} onCheckedChange={() => toggleOne(user._id)} /></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <img src="/avatar.png" alt="" className="h-10 w-10 rounded-full border object-cover p-1 bg-muted/50" />
                          <span className="font-medium">{user.name || "—"}</span>
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="outline" className={roleBadgeClass[role] || "bg-muted text-muted-foreground"}>{role.charAt(0).toUpperCase() + role.slice(1)}</Badge></TableCell>
                      <TableCell>{user.email || "—"}</TableCell>
                      <TableCell>{Number(user.listingCount) || 0}</TableCell>
                      <TableCell><Badge variant="outline" className="bg-green-100 text-green-600 dark:bg-green-500/20 dark:text-green-400 border-green-500/30">Active</Badge></TableCell>
                      <TableCell>{formatDate(user.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-gray-300 dark:border-gray-700"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setViewUser(user)}><UserIcon className="mr-2 h-4 w-4" />View</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => unavailable("Edit user")}><SettingsIcon className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600 focus:text-red-600" onClick={() => unavailable("Delete user")}><LogOutIcon className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between px-2 py-2">
            <div className="text-sm text-muted-foreground">
              {filteredUsers.length === 0 ? "Showing 0 of 0" : "Showing " + ((page - 1) * PAGE_SIZE + 1) + " - " + Math.min(page * PAGE_SIZE, filteredUsers.length) + " of " + filteredUsers.length}
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1 || loading}>Prev</Button>
              <span className="text-sm">Page {page} of {totalPages}</span>
              <Button onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages || loading}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Sheet open={Boolean(viewUser)} onOpenChange={(open) => { if (!open) setViewUser(null) }}>
        <SheetContent side="right" className="w-[420px] overflow-y-auto">
          <SheetHeader><SheetTitle>User Details</SheetTitle><SheetDescription>Registered user information</SheetDescription></SheetHeader>
          {viewUser && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-3 border-b pb-4">
                <img src="/avatar.png" alt="" className="h-11 w-11 rounded-full border bg-muted/50 object-cover" />
                <div><p className="font-semibold">{viewUser.name || "—"}</p><p className="text-sm text-muted-foreground">{viewUser.email || "—"}</p></div>
              </div>
              <UserDetail label="User ID" value={viewUser._id} />
              <UserDetail label="Role" value={viewUser.role} />
              <UserDetail label="Email" value={viewUser.email} />
              <UserDetail label="Total Listings" value={String(Number(viewUser.listingCount) || 0)} />
              <UserDetail label="Status" value="Active" />
              <UserDetail label="Join Date" value={formatDate(viewUser.createdAt)} />
              <UserDetail label="Last Updated" value={formatDate(viewUser.updatedAt)} />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function UserDetail({ label, value }: { label: string; value?: string }) {
  return <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 border-b pb-3 text-sm"><span className="text-muted-foreground">{label}</span><span className="break-words font-medium">{value || "—"}</span></div>
}

function StatCard({ title, value, trend, icon, positive }: {
  title: string
  value: string
  trend: string
  icon: React.ReactNode
  positive?: boolean
}) {
  return (
    <Card>
      <CardContent className="flex justify-between items-center p-6">
        <div>
          <p className="text-md text-muted-foreground">{title}</p>
          <h3 className="text-2xl font-medium">{value}</h3>
          <div className="flex items-center gap-1 mt-1 text-sm font-medium mt-2">
            {positive ? <ArrowUpRight className="h-4 w-5 text-emerald-600" /> : <ArrowDownRight className="h-4 w-5 text-rose-600" />}
            <span>{trend}</span>
          </div>
        </div>
        <div className="rounded-xl bg-muted p-3">{icon}</div>
      </CardContent>
    </Card>
  )
}

