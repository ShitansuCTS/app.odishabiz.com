"use client"

import { useEffect, useMemo, useState, type FormEvent, type ChangeEvent } from "react"
import Link from "next/link"
import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { MoreVertical, Plus, LogOutIcon, SettingsIcon, Search, LoaderCircle, ImagePlus } from "lucide-react"
import { toast } from "sonner"

type CategoryOption = { _id: string; name: string; slug: string }
type Listing = {
  _id: string
  slug?: string
  title: string
  description: string
  category: CategoryOption | string
  email: string
  phone: string
  address?: { district?: string; state?: string; pincode?: string }
  socialMedia?: { facebook?: string; instagram?: string; twitter?: string; linkedin?: string; website?: string }
  imageUrl?: string
  googlePlaceId?: string
  googleRating?: number
  googleReviewsCount?: number
  googleLastUpdated?: string
  status: "active" | "pending" | "inactive"
  createdAt: string
  updatedAt?: string
  owner?: { name?: string; email?: string } | string
}
type ListingForm = {
  title: string
  description: string
  category: string
  email: string
  phone: string
  status: "active" | "pending" | "inactive"
  address: { district: string; state: string; pincode: string }
  socialMedia: { facebook: string; instagram: string; twitter: string; linkedin: string; website: string }
  googlePlaceId: string
  googleRating: string
  googleReviewsCount: string
  googleLastUpdated: string
}

const PAGE_SIZE = 5
const emptyForm: ListingForm = {
  title: "", description: "", category: "", email: "", phone: "", status: "pending",
  address: { district: "", state: "", pincode: "" },
  socialMedia: { facebook: "", instagram: "", twitter: "", linkedin: "", website: "" },
  googlePlaceId: "", googleRating: "", googleReviewsCount: "", googleLastUpdated: "",
}
const statusVariant = (status: Listing["status"]) => {
  if (status === "active") return "bg-green-100 text-green-600 dark:bg-green-500/20 dark:text-green-400 border-green-500/30"
  if (status === "pending") return "bg-yellow-100 text-yellow-600 dark:bg-yellow-500/20 dark:text-yellow-400 border-yellow-500/30"
  return "bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400 border-red-500/30"
}
const displayStatus = (status: Listing["status"]) => status[0].toUpperCase() + status.slice(1)
const categoryId = (category: Listing["category"]) => typeof category === "string" ? category : category?._id || ""
const categoryName = (category: Listing["category"]) => typeof category === "string" ? "—" : category?.name || "—"
const createdByName = (owner: Listing["owner"]) => typeof owner === "string" ? owner : owner?.name || owner?.email || "—"
const formatDate = (value?: string) => value && !Number.isNaN(new Date(value).getTime()) ? new Date(value).toLocaleDateString() : "—"
const toLocalDateTime = (value?: string) => {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function ProductList() {
  const [search, setSearch] = useState("")
  const [date, setDate] = useState("")
  const [status, setStatus] = useState("all")
  const [category, setCategory] = useState("all")
  const [page, setPage] = useState(1)
  const [listings, setListings] = useState<Listing[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeListing, setActiveListing] = useState<Listing | null>(null)
  const [form, setForm] = useState<ListingForm>(emptyForm)
  const [image, setImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState("")
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!image) {
      setImagePreview(activeListing?.imageUrl || "")
      return
    }
    const preview = URL.createObjectURL(image)
    setImagePreview(preview)
    return () => URL.revokeObjectURL(preview)
  }, [image, activeListing?.imageUrl])

  useEffect(() => {
    let active = true
    fetch("/api/v1/category", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok || !result.success) throw new Error(result.message || "Could not load categories.")
        if (active) setCategories(result.categories ?? result.data?.categories ?? [])
      })
      .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not load categories."))
    return () => { active = false }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
    if (search.trim()) params.set("search", search.trim())
    if (date) params.set("date", date)
    if (status !== "all") params.set("status", status)
    if (category !== "all") params.set("category", category)
    setLoading(true)
    fetch(`/api/v1/products?${params.toString()}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok || !result.success) throw new Error(result.message || "Could not load listings.")
        setListings(result.listings || [])
        setTotal(result.total || 0)
        setTotalPages(result.totalPages || 0)
        if (result.totalPages > 0 && page > result.totalPages) {
          setPage(result.totalPages)
          return
        }
        setSelected([])
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return
        toast.error(error instanceof Error ? error.message : "Could not load listings.")
        setListings([])
        setTotal(0)
        setTotalPages(0)
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [page, search, date, status, category, refreshKey])

  const selectedRows = useMemo(() => listings.filter((listing) => selected.includes(listing._id)), [listings, selected])
  const allSelected = listings.length > 0 && listings.every((listing) => selected.includes(listing._id))
  const toggleAll = (checked: boolean) => setSelected(checked ? listings.map((listing) => listing._id) : [])
  const toggleOne = (id: string) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])

  const exportToCSV = (rows: Listing[]) => {
    const headers = ["Name", "Category", "Status", "Created By", "Created At"]
    const values = rows.map((listing) => [listing.title, categoryName(listing.category), displayStatus(listing.status), createdByName(listing.owner), formatDate(listing.createdAt)])
    const csv = [headers, ...values].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "product-listings.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  const openEditor = (listing: Listing) => {
    setActiveListing(listing)
    setForm({
      title: listing.title || "",
      description: listing.description || "",
      category: categoryId(listing.category),
      email: listing.email || "",
      phone: listing.phone || "",
      status: listing.status,
      address: { district: listing.address?.district || "", state: listing.address?.state || "", pincode: listing.address?.pincode || "" },
      socialMedia: {
        facebook: listing.socialMedia?.facebook || "",
        instagram: listing.socialMedia?.instagram || "",
        twitter: listing.socialMedia?.twitter || "",
        linkedin: listing.socialMedia?.linkedin || "",
        website: listing.socialMedia?.website || "",
      },
      googlePlaceId: listing.googlePlaceId || "",
      googleRating: listing.googleRating === undefined ? "" : String(listing.googleRating),
      googleReviewsCount: listing.googleReviewsCount === undefined ? "" : String(listing.googleReviewsCount),
      googleLastUpdated: toLocalDateTime(listing.googleLastUpdated),
    })
    setImage(null)
  }

  const updateForm = <K extends keyof ListingForm>(field: K, value: ListingForm[K]) => setForm((current) => ({ ...current, [field]: value }))
  const updateAddress = (field: keyof ListingForm["address"], value: string) => setForm((current) => ({ ...current, address: { ...current.address, [field]: value } }))
  const updateSocial = (field: keyof ListingForm["socialMedia"], value: string) => setForm((current) => ({ ...current, socialMedia: { ...current.socialMedia, [field]: value } }))

  const saveListing = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!activeListing) return
    if (!form.title.trim()) return toast.error("Listing name is required.")
    if (!form.description.trim()) return toast.error("Description is required.")
    if (!form.category) return toast.error("Choose a category.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return toast.error("Enter a valid email address.")
    if (form.phone.trim().length < 6) return toast.error("Phone number must contain at least 6 characters.")
    if (!form.address.state.trim() || !form.address.district.trim() || form.address.pincode.trim().length < 3) return toast.error("State, district, and a valid pincode are required.")
    if (form.googleRating && (!Number.isFinite(Number(form.googleRating)) || Number(form.googleRating) < 0 || Number(form.googleRating) > 5)) return toast.error("Google rating must be between 0 and 5.")
    if (form.googleReviewsCount && (!Number.isInteger(Number(form.googleReviewsCount)) || Number(form.googleReviewsCount) < 0)) return toast.error("Review count must be a non-negative whole number.")

    setSaving(true)
    try {
      const payload = new FormData()
      payload.set("title", form.title.trim())
      payload.set("description", form.description.trim())
      payload.set("category", form.category)
      payload.set("email", form.email.trim())
      payload.set("phone", form.phone.trim())
      payload.set("address", JSON.stringify({ ...form.address, pincode: form.address.pincode.trim() }))
      payload.set("socialMedia", JSON.stringify(form.socialMedia))
      payload.set("status", form.status)
      payload.set("googlePlaceId", form.googlePlaceId.trim())
      payload.set("googleRating", form.googleRating)
      payload.set("googleReviewsCount", form.googleReviewsCount)
      payload.set("googleLastUpdated", form.googleLastUpdated)
      if (image) payload.set("image", image)
      const response = await fetch(`/api/v1/products/${activeListing._id}`, { method: "PUT", body: payload, credentials: "same-origin" })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.success) throw new Error(result.message || "Could not update listing.")
      toast.success("Listing updated.")
      setActiveListing(null)
      setImage(null)
      setRefreshKey((current) => current + 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update listing.")
    } finally {
      setSaving(false)
    }
  }

  const deleteListing = async (listing: Listing) => {
    if (!window.confirm(`Delete “${listing.title}”? This cannot be undone.`)) return
    setDeleting(true)
    try {
      const response = await fetch(`/api/v1/products/${listing._id}`, { method: "DELETE", credentials: "same-origin" })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.success) throw new Error(result.message || "Could not delete listing.")
      toast.success("Listing deleted.")
      setRefreshKey((current) => current + 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete listing.")
    } finally {
      setDeleting(false)
    }
  }

  const deleteSelected = async () => {
    if (!selected.length || !window.confirm(`Delete ${selected.length} selected listing(s)? This cannot be undone.`)) return
    setDeleting(true)
    try {
      const results = await Promise.all(selected.map(async (id) => {
        const response = await fetch(`/api/v1/products/${id}`, { method: "DELETE", credentials: "same-origin" })
        return { response, result: await response.json().catch(() => ({})) }
      }))
      const failed = results.filter(({ response, result }) => !response.ok || !result.success)
      if (failed.length) toast.error(failed[0].result.message || `${failed.length} listing(s) could not be deleted.`)
      else toast.success(`${selected.length} listing(s) deleted.`)
      setSelected([])
      setRefreshKey((current) => current + 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete selected listings.")
      setRefreshKey((current) => current + 1)
    } finally {
      setDeleting(false)
    }
  }

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null
    if (file && !file.type.startsWith("image/")) return toast.error("Choose an image file.")
    if (file && file.size > 5 * 1024 * 1024) return toast.error("Image must be 5 MB or smaller.")
    setImage(file)
  }

  const closeEditor = (open: boolean) => {
    if (!open && !saving) {
      setActiveListing(null)
      setImage(null)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b py-4 flex-wrap gap-3">
          <div><CardTitle className="text-lg mb-0">Products List</CardTitle><CardDescription>Details about each product listing</CardDescription></div>
          <div className="relative mb-0 max-w-lg w-[280px]"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input placeholder="Search by product name..." className="pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></div>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          {selected.length > 0 && <div className="mb-4 flex items-center justify-between rounded-lg border bg-muted/40 px-4 py-2"><p className="text-sm text-muted-foreground">{selected.length} selected</p><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => exportToCSV(selectedRows)}>Export</Button><Button size="sm" variant="destructive" onClick={() => void deleteSelected()} disabled={deleting}>{deleting ? "Deleting…" : "Delete"}</Button></div></div>}
          <div className="flex flex-wrap gap-3 justify-between items-center">
            <div className="flex gap-3 flex-wrap">
              <Input type="date" aria-label="Filter by created date" className="w-[160px]" value={date} onChange={(event) => { setDate(event.target.value); setPage(1) }} />
              <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1) }}><SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="inactive">Inactive</SelectItem></SelectContent></Select>
              <Select value={category} onValueChange={(value) => { setCategory(value); setPage(1) }}><SelectTrigger className="w-[160px]"><SelectValue placeholder="Category" /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{categories.map((item) => <SelectItem key={item._id} value={item._id}>{item.name}</SelectItem>)}</SelectContent></Select>
            </div>
            <Link href="/products/add-listing"><Button size="sm"><Plus className="mr-1 h-5 w-5" />Add Listing</Button></Link>
          </div>
          <div className="relative w-full overflow-x-auto">
            <Table className="min-w-[900px]">
              <TableHeader><TableRow><TableHead className="w-10"><Checkbox checked={allSelected} onCheckedChange={(value) => toggleAll(Boolean(value))} disabled={!listings.length} /></TableHead><TableHead>Product</TableHead><TableHead>Category</TableHead><TableHead>Status</TableHead><TableHead>Created By</TableHead><TableHead>Created At</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {loading ? <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Loading listings…</TableCell></TableRow> : listings.length === 0 ? <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No listings found.</TableCell></TableRow> : listings.map((listing) => (
                  <TableRow key={listing._id}>
                    <TableCell><Checkbox checked={selected.includes(listing._id)} onCheckedChange={() => toggleOne(listing._id)} /></TableCell>
                    <TableCell><div className="flex items-center gap-3">{listing.imageUrl ? <Image src={listing.imageUrl} alt={listing.title} width={40} height={40} unoptimized className="h-10 w-10 rounded-full border object-cover p-1 bg-muted/50" /> : <div className="h-10 w-10 rounded-full border bg-muted/50" />}<span className="font-medium">{listing.title}</span></div></TableCell>
                    <TableCell>{categoryName(listing.category)}</TableCell>
                    <TableCell><Badge className={statusVariant(listing.status)} variant="outline">{displayStatus(listing.status)}</Badge></TableCell>
                    <TableCell>{createdByName(listing.owner)}</TableCell>
                    <TableCell>{formatDate(listing.createdAt)}</TableCell>
                    <TableCell className="text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-gray-300 dark:border-gray-700" disabled={deleting}><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => openEditor(listing)}><SettingsIcon className="mr-2 size-4" />Edit</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem className="text-red-600 focus:text-red-600" onClick={() => void deleteListing(listing)}><LogOutIcon className="mr-2 size-4" />Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-between px-2 py-2"><div className="text-sm text-muted-foreground">{total === 0 ? "Showing 0 of 0" : `Showing ${(page - 1) * PAGE_SIZE + 1} - ${Math.min(page * PAGE_SIZE, total)} of ${total}`}</div><div className="flex items-center gap-2"><Button onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1 || loading}>Prev</Button><span className="text-sm">Page {page} of {Math.max(totalPages, 1)}</span><Button onClick={() => setPage((current) => Math.min(Math.max(totalPages, 1), current + 1))} disabled={page >= totalPages || totalPages === 0 || loading}>Next</Button></div></div>
        </CardContent>
      </Card>

      <Sheet open={Boolean(activeListing)} onOpenChange={closeEditor}>
        <SheetContent side="right" className="w-full overflow-y-auto bg-background p-0 shadow-2xl sm:w-[40vw] sm:max-w-none">
          <SheetHeader className="border-b bg-muted/40 px-6 py-5 text-left">
            <SheetTitle className="text-2xl font-semibold text-primary">Edit Listing</SheetTitle>
            <SheetDescription>Update listing details and save changes.</SheetDescription>
          </SheetHeader>
          {activeListing && <form onSubmit={saveListing} className="space-y-6 px-6 py-6">
            <section className="space-y-4">
              <h3 className="text-lg font-semibold">Basic Information</h3>
              <div className="space-y-2"><Label htmlFor="edit-listing-title">Business Title</Label><Input id="edit-listing-title" required maxLength={160} value={form.title} onChange={(event) => updateForm("title", event.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="edit-listing-description">Description</Label><Textarea id="edit-listing-description" required rows={4} value={form.description} onChange={(event) => updateForm("description", event.target.value)} /></div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label htmlFor="edit-listing-category">Category</Label><Select value={form.category} onValueChange={(value) => updateForm("category", value)}><SelectTrigger id="edit-listing-category"><SelectValue placeholder="Select category" /></SelectTrigger><SelectContent>{categories.map((item) => <SelectItem key={item._id} value={item._id}>{item.name}</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-2"><Label htmlFor="edit-listing-status">Status</Label><Select value={form.status} onValueChange={(value: ListingForm["status"]) => updateForm("status", value)}><SelectTrigger id="edit-listing-status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">Pending</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem></SelectContent></Select></div>
              </div>
            </section>

            <section className="space-y-4 border-t pt-5">
              <h3 className="text-lg font-semibold">Contact Details</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="edit-listing-phone">Phone</Label><Input id="edit-listing-phone" required type="tel" value={form.phone} onChange={(event) => updateForm("phone", event.target.value)} /></div><div className="space-y-2"><Label htmlFor="edit-listing-email">Email</Label><Input id="edit-listing-email" required type="email" value={form.email} onChange={(event) => updateForm("email", event.target.value)} /></div></div>
            </section>

            <section className="space-y-4 border-t pt-5">
              <h3 className="text-lg font-semibold">Address</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3"><div className="space-y-2"><Label htmlFor="edit-listing-state">State</Label><Input id="edit-listing-state" required value={form.address.state} onChange={(event) => updateAddress("state", event.target.value)} /></div><div className="space-y-2"><Label htmlFor="edit-listing-district">District</Label><Input id="edit-listing-district" required value={form.address.district} onChange={(event) => updateAddress("district", event.target.value)} /></div><div className="space-y-2"><Label htmlFor="edit-listing-pincode">Pincode</Label><Input id="edit-listing-pincode" required inputMode="numeric" value={form.address.pincode} onChange={(event) => updateAddress("pincode", event.target.value)} /></div></div>
            </section>

            <section className="space-y-4 border-t pt-5">
              <h3 className="text-lg font-semibold">Social Links</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{(["facebook", "instagram", "twitter", "linkedin", "website"] as const).map((field) => <div key={field} className="space-y-2"><Label htmlFor={`edit-social-${field}`}>{field[0].toUpperCase() + field.slice(1)}</Label><Input id={`edit-social-${field}`} type="url" value={form.socialMedia[field]} onChange={(event) => updateSocial(field, event.target.value)} /></div>)}</div>
            </section>

            <section className="space-y-4 border-t pt-5">
              <h3 className="text-lg font-semibold">Google Business Details</h3>
              <div className="space-y-2"><Label htmlFor="edit-google-place-id">Google Place ID</Label><Input id="edit-google-place-id" value={form.googlePlaceId} onChange={(event) => updateForm("googlePlaceId", event.target.value)} /></div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="edit-google-rating">Rating (0–5)</Label><Input id="edit-google-rating" type="number" min="0" max="5" step="0.1" value={form.googleRating} onChange={(event) => updateForm("googleRating", event.target.value)} /></div><div className="space-y-2"><Label htmlFor="edit-google-reviews">Review Count</Label><Input id="edit-google-reviews" type="number" min="0" step="1" value={form.googleReviewsCount} onChange={(event) => updateForm("googleReviewsCount", event.target.value)} /></div></div>
              <div className="space-y-2"><Label htmlFor="edit-google-updated">Google Data Last Updated</Label><Input id="edit-google-updated" type="datetime-local" value={form.googleLastUpdated} onChange={(event) => updateForm("googleLastUpdated", event.target.value)} /></div>
            </section>

            <section className="space-y-4 border-t pt-5">
              <h3 className="text-lg font-semibold">Logo</h3>
              {imagePreview ? <Image src={imagePreview} alt={`${form.title || "Listing"} logo preview`} width={160} height={160} unoptimized className="h-32 w-32 rounded-lg border bg-muted object-cover" /> : <div className="flex h-32 w-32 items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground"><ImagePlus className="size-5" /></div>}
              <div className="space-y-2"><Label htmlFor="edit-listing-image">Replace logo</Label><Input id="edit-listing-image" type="file" accept="image/*" onChange={handleImageChange} /></div>
            </section>

            <section className="space-y-3 border-t pt-5 text-sm">
              <h3 className="text-lg font-semibold">Listing Information</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><div><p className="text-muted-foreground">Slug</p><p className="break-all">{activeListing.slug || "—"}</p></div><div><p className="text-muted-foreground">Created By</p><p>{createdByName(activeListing.owner)}</p></div><div><p className="text-muted-foreground">Created At</p><p>{formatDate(activeListing.createdAt)}</p></div><div><p className="text-muted-foreground">Updated At</p><p>{formatDate(activeListing.updatedAt)}</p></div></div>
            </section>

            <div className="flex justify-end gap-3 border-t pt-5"><Button type="button" variant="outline" onClick={() => closeEditor(false)} disabled={saving}>Cancel</Button><Button type="submit" disabled={saving}>{saving && <LoaderCircle className="mr-2 size-4 animate-spin" />}{saving ? "Saving…" : "Save Changes"}</Button></div>
          </form>}
        </SheetContent>
      </Sheet>
    </div>
  )
}
