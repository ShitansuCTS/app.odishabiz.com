"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import { AlertCircle, CheckCircle, Download, Eye, MoreVertical, Search, UserIcon, Wallet, LoaderCircle } from "lucide-react"
import { toast } from "sonner"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Enquiry = {
  _id: string
  firstName: string
  lastName?: string
  email: string
  phone?: string
  purpose: string
  message: string
  createdAt: string
}

const PAGE_SIZE = 5
const SOURCE = "Website Contact Form"
const purposeBadgeClass: Record<string, string> = {
  project: "border-blue-500/30 bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  support: "border-amber-500/30 bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  partnership: "border-purple-500/30 bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
  career: "border-emerald-500/30 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  other: "border-gray-500/30 bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-300",
}

function getName(enquiry: Enquiry) {
  return [enquiry.firstName, enquiry.lastName].filter(Boolean).join(" ").trim() || "Unknown customer"
}

function formatDate(value?: string, withTime = false) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString(undefined, withTime
    ? { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }
    : { year: "numeric", month: "short", day: "numeric" })
}

function dateKey(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-")
}

function csvValue(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? "'" + value : value
  return '"' + safe.replaceAll('"', '""') + '"'
}

export default function Allenquiries() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [dateFilter, setDateFilter] = useState("")
  const [sourceFilter, setSourceFilter] = useState("all")
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string[]>([])
  const [viewEnquiry, setViewEnquiry] = useState<Enquiry | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    async function fetchEnquiries() {
      setLoading(true)
      setError("")
      try {
        const response = await fetch("/api/v1/lead/website-lead", {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        })
        const result = await response.json().catch(() => ({}))
        if (!response.ok || !result.success) throw new Error(result.message || "Could not load enquiries.")
        setEnquiries(Array.isArray(result.leads) ? result.leads : [])
        setSelected([])
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return
        const message = cause instanceof Error ? cause.message : "Could not load enquiries."
        setError(message)
        setEnquiries([])
        toast.error(message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void fetchEnquiries()
    return () => controller.abort()
  }, [])

  const numberById = useMemo(
    () => new Map(enquiries.map((item, index) => [item._id, "WCF-" + String(index + 1).padStart(3, "0")])),
    [enquiries]
  )

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim()
    return enquiries.filter((item) => {
      const searchText = [numberById.get(item._id), getName(item), item.email, item.phone, item.purpose, item.message]
        .join(" ").toLowerCase()
      return (!query || searchText.includes(query))
        && (!dateFilter || dateKey(item.createdAt) === dateFilter)
        && (sourceFilter === "all" || sourceFilter === SOURCE)
    })
  }, [dateFilter, enquiries, numberById, search, sourceFilter])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const start = (page - 1) * PAGE_SIZE
  const visible = filtered.slice(start, start + PAGE_SIZE)
  const visibleIds = visible.map((item) => item._id)
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id))
  const selectedRows = enquiries.filter((item) => selected.includes(item._id))

  const selectAll = (checked: boolean) => setSelected((current) => checked
    ? [...new Set([...current, ...visibleIds])]
    : current.filter((id) => !visibleIds.includes(id)))

  const exportSelected = () => {
    if (!selectedRows.length) return
    const header = ["Enquiry No.", "Customer Name", "Email", "Phone Number", "Purpose", "Date", "Source", "Message"]
    const rows = selectedRows.map((item) => [
      numberById.get(item._id) || "", getName(item), item.email || "", item.phone || "",
      item.purpose || "", formatDate(item.createdAt, true), SOURCE, item.message || "",
    ])
    const csv = [header, ...rows].map((row) => row.map((value) => csvValue(String(value))).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "website-enquiries.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  const today = dateKey(new Date().toISOString())
  const todaysCount = enquiries.filter((item) => dateKey(item.createdAt) === today).length
  const projectCount = enquiries.filter((item) => item.purpose === "project").length
  const otherCount = enquiries.filter((item) => item.purpose !== "project" && item.purpose !== "support").length

  return (
    <div className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
        <OrderStatCard icon={<Eye className="h-6 w-6 text-sky-600" />} value={enquiries.length} label="All Enquiries" />
        <OrderStatCard icon={<CheckCircle className="h-6 w-6 text-emerald-600" />} value={todaysCount} label="Today" />
        <OrderStatCard icon={<Wallet className="h-6 w-6 text-amber-600" />} value={projectCount} label="Project Enquiries" />
        <OrderStatCard icon={<AlertCircle className="h-6 w-6 text-rose-600" />} value={otherCount} label="Other Enquiries" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Enquiries</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-[260px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search enquiries..." className="pl-9" value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input type="date" aria-label="Filter by date" className="w-[160px]" value={dateFilter}
                onChange={(event) => { setDateFilter(event.target.value); setPage(1) }} />
              <Select value={sourceFilter} onValueChange={(value) => { setSourceFilter(value); setPage(1) }}>
                <SelectTrigger className="w-[200px]" aria-label="Filter by source"><SelectValue placeholder="Source" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value={SOURCE}>{SOURCE}</SelectItem>
                </SelectContent>
              </Select>
              {selected.length > 0 && (
                <Button variant="outline" size="sm" onClick={exportSelected}>
                  <Download className="mr-2 h-4 w-4" />Export ({selected.length})
                </Button>
              )}
            </div>
          </div>

          {error && !loading ? (
            <div className="rounded-md border p-6 text-center text-destructive">{error}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox checked={allSelected} onCheckedChange={(value) => selectAll(Boolean(value))}
                      disabled={loading || visible.length === 0} aria-label="Select all enquiries on this page" />
                  </TableHead>
                  <TableHead>Enquiry No.</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone Number</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                    <LoaderCircle className="mr-2 inline h-4 w-4 animate-spin" />Loading enquiries...
                  </TableCell></TableRow>
                ) : visible.length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="py-6 text-center text-muted-foreground">No matching enquiries found.</TableCell></TableRow>
                ) : visible.map((item) => (
                  <TableRow key={item._id}>
                    <TableCell><Checkbox checked={selected.includes(item._id)}
                      onCheckedChange={() => setSelected((current) => current.includes(item._id) ? current.filter((id) => id !== item._id) : [...current, item._id])} /></TableCell>
                    <TableCell className="font-medium">{numberById.get(item._id)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <img src="/avatar.png" alt="" className="h-8 w-8 rounded-full border bg-muted/50 object-cover" />
                        <span>{getName(item)}</span>
                      </div>
                    </TableCell>
                    <TableCell>{item.email || "—"}</TableCell>
                    <TableCell>{item.phone || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={purposeBadgeClass[item.purpose?.toLowerCase()] || purposeBadgeClass.other}>
                        {item.purpose || "—"}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(item.createdAt)}</TableCell>
                    <TableCell>{SOURCE}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-gray-300 dark:border-gray-700">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setViewEnquiry(item)}>
                            <UserIcon className="mr-2 h-4 w-4" />View
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-muted-foreground">
              {filtered.length === 0 ? "Result 0 of 0" : "Result " + (start + 1) + "–" + Math.min(start + PAGE_SIZE, filtered.length) + " of " + filtered.length}
            </span>
            <div className="flex gap-2">
              <Button size="sm" disabled={page === 1 || loading} onClick={() => setPage((current) => current - 1)}>Prev</Button>
              <span className="flex items-center px-1 text-sm text-muted-foreground">Page {page} of {Math.max(totalPages, 1)}</span>
              <Button size="sm" disabled={page >= totalPages || totalPages === 0 || loading}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Next</Button>
            </div>
          </div>
        </CardContent>

        <Sheet open={Boolean(viewEnquiry)} onOpenChange={(open) => { if (!open) setViewEnquiry(null) }}>
          <SheetContent side="right" className="w-[420px] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Enquiry Details</SheetTitle>
              <SheetDescription>Website contact form submission</SheetDescription>
            </SheetHeader>
            {viewEnquiry && (
              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3 border-b pb-4">
                  <img src="/avatar.png" alt="" className="h-11 w-11 rounded-full border bg-muted/50 object-cover" />
                  <div>
                    <p className="font-semibold">{getName(viewEnquiry)}</p>
                    <p className="text-sm text-muted-foreground">{numberById.get(viewEnquiry._id)}</p>
                  </div>
                </div>
                <EnquiryDetail label="Email" value={viewEnquiry.email || "—"} />
                <EnquiryDetail label="Phone Number" value={viewEnquiry.phone || "—"} />
                <EnquiryDetail label="Purpose" value={viewEnquiry.purpose || "—"} />
                <EnquiryDetail label="Date" value={formatDate(viewEnquiry.createdAt, true)} />
                <EnquiryDetail label="Source" value={SOURCE} />
                <div className="space-y-2 border-t pt-4">
                  <p className="text-sm font-medium">Message</p>
                  <div className="whitespace-pre-wrap break-words rounded-md border bg-muted/30 p-3 text-sm">{viewEnquiry.message || "—"}</div>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </Card>
    </div>
  )
}

function EnquiryDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 border-b pb-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="break-words font-medium">{value}</span>
    </div>
  )
}

function OrderStatCard({ icon, value, label }: { icon: ReactNode; value: string | number; label: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border">{icon}</div>
        <div>
          <h3 className="text-2xl font-semibold">{value}</h3>
          <p className="text-md text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

