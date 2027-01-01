"use client"

import { useEffect, useMemo, useState, type ChangeEvent } from "react"
import Image from "next/image"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Search, Plus, MoreVertical, UserIcon, SettingsIcon, LogOutIcon } from "lucide-react"
import { toast } from "sonner"

type Category = {
  _id: string
  name: string
  slug: string
  metaTitle?: string
  metaDescription?: string
  imageUrl?: string
  isActive: boolean
  order?: number
  totalListings: number
  createdAt?: string
}
type CategoryForm = {
  name: string
  metaTitle: string
  metaDescription: string
  isActive: boolean
  image: File | null
}

const emptyForm: CategoryForm = {
  name: "",
  metaTitle: "",
  metaDescription: "",
  isActive: true,
  image: null,
}
const PAGE_SIZE = 5

const statusClass = (active: boolean) => active
  ? "bg-green-100 text-green-600 dark:bg-green-500/20 dark:text-green-400 border-green-500/30"
  : "bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400 border-red-500/30"

export default function CategoryList() {
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [form, setForm] = useState<CategoryForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [existingImageUrl, setExistingImageUrl] = useState("")
  const [imagePreview, setImagePreview] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!form.image) {
      setImagePreview(existingImageUrl)
      return
    }
    const preview = URL.createObjectURL(form.image)
    setImagePreview(preview)
    return () => URL.revokeObjectURL(preview)
  }, [form.image, existingImageUrl])

  const fetchCategories = async (showError = true) => {
    setLoading(true)
    try {
      const response = await fetch("/api/v1/category", { cache: "no-store", credentials: "same-origin" })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.success) throw new Error(result.message || "Failed to load categories.")
      setCategories(result.categories ?? result.data?.categories ?? [])
      setSelected([])
    } catch (error) {
      if (showError) toast.error(error instanceof Error ? error.message : "Failed to load categories.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchCategories()
  }, [])

  const filtered = useMemo(() => categories.filter((category) =>
    `${category.name} ${category.slug} ${category.metaDescription || ""} ${category.isActive ? "active" : "inactive"}`.toLowerCase().includes(search.toLowerCase())
  ), [categories, search])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const start = (page - 1) * PAGE_SIZE
  const paginated = filtered.slice(start, start + PAGE_SIZE)
  const deletableOnPage = paginated.filter((category) => category.totalListings === 0)
  const isAllSelected = deletableOnPage.length > 0 && deletableOnPage.every((category) => selected.includes(category._id))

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelected((current) => current.filter((id) => !deletableOnPage.some((category) => category._id === id)))
    } else {
      setSelected((current) => [...new Set([...current, ...deletableOnPage.map((category) => category._id)])])
    }
  }

  const handleSelectOne = (id: string) => {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  const startCreate = () => {
    setEditingId(null)
    setExistingImageUrl("")
    setForm(emptyForm)
    setOpen(true)
  }

  const startEdit = (category: Category) => {
    setEditingId(category._id)
    setExistingImageUrl(category.imageUrl || "")
    setForm({
      name: category.name,
      metaTitle: category.metaTitle || "",
      metaDescription: category.metaDescription || "",
      isActive: category.isActive,
      image: null,
    })
    setOpen(true)
  }

  const updateForm = <K extends keyof CategoryForm>(field: K, value: CategoryForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const image = event.target.files?.[0] || null
    if (image && !image.type.startsWith("image/")) {
      toast.error("Choose an image file.")
      event.target.value = ""
      return
    }
    if (image && image.size > 5 * 1024 * 1024) {
      toast.error("Category logo must be 5 MB or smaller.")
      event.target.value = ""
      return
    }
    updateForm("image", image)
  }

  const handleSave = async () => {
    const name = form.name.trim()
    const metaTitle = form.metaTitle.trim()
    const metaDescription = form.metaDescription.trim()
    if (!name) return toast.error("Category name is required.")
    if (name.length > 120) return toast.error("Category name cannot exceed 120 characters.")
    if (metaTitle.length > 200) return toast.error("Meta title cannot exceed 200 characters.")
    if (metaDescription.length > 500) return toast.error("Meta description cannot exceed 500 characters.")

    setSaving(true)
    try {
      const payload = new FormData()
      payload.set("name", name)
      payload.set("metaTitle", metaTitle)
      payload.set("metaDescription", metaDescription)
      payload.set("isActive", String(form.isActive))
      if (form.image) payload.set("image", form.image)
      const response = await fetch(editingId ? `/api/v1/category/${editingId}` : "/api/v1/category", {
        method: editingId ? "PUT" : "POST",
        body: payload,
        credentials: "same-origin",
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.success) throw new Error(result.message || `Failed to ${editingId ? "update" : "create"} category.`)
      toast.success(editingId ? "Category updated." : "Category created.")
      setOpen(false)
      setForm(emptyForm)
      setExistingImageUrl("")
      setEditingId(null)
      await fetchCategories(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Category could not be saved.")
    } finally {
      setSaving(false)
    }
  }

  const deleteOne = async (id: string) => {
    const category = categories.find((item) => item._id === id)
    if (category && category.totalListings > 0) {
      toast.error(`This category has ${category.totalListings} listing${category.totalListings === 1 ? "" : "s"} and cannot be deleted.`)
      return
    }
    if (!window.confirm("Delete this category?")) return
    setDeleting(true)
    try {
      const response = await fetch(`/api/v1/category/${id}`, { method: "DELETE", credentials: "same-origin" })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.success) throw new Error(result.message || "Failed to delete category.")
      toast.success("Category deleted.")
      await fetchCategories(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Category could not be deleted.")
      await fetchCategories(false)
    } finally {
      setDeleting(false)
    }
  }

  const deleteSelected = async () => {
    const ids = selected.filter((id) => categories.find((category) => category._id === id)?.totalListings === 0)
    if (!ids.length) return toast.error("No selected categories can be deleted because they contain listings.")
    if (!window.confirm(`Delete ${ids.length} selected categor${ids.length === 1 ? "y" : "ies"}?`)) return
    setDeleting(true)
    try {
      const results = await Promise.all(ids.map(async (id) => {
        const response = await fetch(`/api/v1/category/${id}`, { method: "DELETE", credentials: "same-origin" })
        const result = await response.json().catch(() => ({}))
        return { response, result }
      }))
      const failed = results.filter(({ response, result }) => !response.ok || !result.success)
      if (failed.length) {
        toast.error(failed[0].result.message || `${failed.length} category deletion(s) failed.`)
      } else {
        toast.success(`${ids.length} categor${ids.length === 1 ? "y" : "ies"} deleted.`)
      }
      await fetchCategories(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Some categories could not be deleted.")
      await fetchCategories(false)
    } finally {
      setDeleting(false)
    }
  }

  const handleView = async (category: Category) => {
    try {
      const response = await fetch(`/api/v1/category/slug/${encodeURIComponent(category.slug)}`, { cache: "no-store" })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.success) throw new Error(result.message || "Failed to fetch category.")
      toast.message(result.category?.name || category.name, { description: result.category?.metaDescription || "No category description." })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not view category.")
    }
  }

  const closeSheet = (nextOpen: boolean) => {
    if (saving) return
    setOpen(nextOpen)
    if (!nextOpen) {
      setForm(emptyForm)
      setExistingImageUrl("")
      setEditingId(null)
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle>Category List</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-[260px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search categories..." className="pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
          </div>
          <div className="flex gap-2">
            {selected.length > 0 && <Button variant="destructive" size="sm" onClick={() => void deleteSelected()} disabled={deleting}>{deleting ? "Deleting…" : `Delete Selected (${selected.length})`}</Button>}
            <Button onClick={startCreate}><Plus className="mr-1 h-4 w-4" />Add Category</Button>
          </div>
        </div>

        {loading ? (
          <div className="rounded-md border p-6 text-center text-muted-foreground">Loading categories…</div>
        ) : paginated.length === 0 ? (
          <div className="rounded-md border p-6 text-center text-muted-foreground">No matching categories found.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"><Checkbox checked={isAllSelected} onCheckedChange={handleSelectAll} disabled={!deletableOnPage.length} /></TableHead>
                <TableHead>Image</TableHead>
                <TableHead>Category Name</TableHead>
                <TableHead>Slug URL</TableHead>
                <TableHead>Total Listings</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((category) => (
                <TableRow key={category._id}>
                  <TableCell><Checkbox checked={selected.includes(category._id)} onCheckedChange={() => handleSelectOne(category._id)} disabled={category.totalListings > 0} aria-label={category.totalListings > 0 ? "Category with listings cannot be bulk deleted" : `Select ${category.name}`} /></TableCell>
                  <TableCell>{category.imageUrl ? <Image src={category.imageUrl} alt={category.name} width={40} height={40} unoptimized className="h-10 w-10 rounded-full border object-cover bg-muted/50 p-1" /> : <div className="flex h-10 w-10 items-center justify-center rounded-full border bg-muted/50 text-xs text-muted-foreground">No img</div>}</TableCell>
                  <TableCell className="font-medium">{category.name}</TableCell>
                  <TableCell><span className="text-muted-foreground">/{category.slug}</span></TableCell>
                  <TableCell>{category.totalListings}</TableCell>
                  <TableCell><Badge className={statusClass(category.isActive)} variant="outline">{category.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                  <TableCell>{category.createdAt ? new Date(category.createdAt).toLocaleDateString() : "—"}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-gray-300 dark:border-gray-700" disabled={deleting}><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => void handleView(category)}><UserIcon className="mr-2 h-4 w-4" />View</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => startEdit(category)}><SettingsIcon className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600 focus:text-red-600" disabled={category.totalListings > 0} onClick={() => void deleteOne(category._id)}><LogOutIcon className="mr-2 h-4 w-4" />{category.totalListings > 0 ? "Has Listings" : "Delete"}</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="text-sm text-muted-foreground">Result {filtered.length ? start + 1 : 0}–{Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}</span>
          <div className="flex gap-2">
            <Button size="sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Prev</Button>
            <Button size="sm" disabled={page >= totalPages || totalPages === 0} onClick={() => setPage((current) => current + 1)}>Next</Button>
          </div>
        </div>
      </CardContent>

      <Sheet open={open} onOpenChange={closeSheet}>
        <SheetContent side="right" className="w-[420px]">
          <SheetHeader><SheetTitle>{editingId ? "Edit Category" : "Add New Category"}</SheetTitle></SheetHeader>
          <div className="mt-6 space-y-4">
            <div className="space-y-2"><Label htmlFor="category-name">Catname</Label><Input id="category-name" value={form.name} maxLength={120} onChange={(event) => updateForm("name", event.target.value)} placeholder="Category name" /></div>
            <div className="space-y-2"><Label htmlFor="category-meta-title">Meta title</Label><Input id="category-meta-title" value={form.metaTitle} maxLength={200} onChange={(event) => updateForm("metaTitle", event.target.value)} placeholder="Meta title" /></div>
            <div className="space-y-2"><Label htmlFor="category-meta-description">Meta description</Label><Textarea id="category-meta-description" rows={3} maxLength={500} value={form.metaDescription} onChange={(event) => updateForm("metaDescription", event.target.value)} placeholder="Meta description" /></div>
            <div className="space-y-2"><Label htmlFor="category-status">Status</Label><Select value={form.isActive ? "active" : "inactive"} onValueChange={(value) => updateForm("isActive", value === "active")}><SelectTrigger id="category-status"><SelectValue placeholder="Select status" /></SelectTrigger><SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><Label htmlFor="category-image">Logo</Label><Input id="category-image" type="file" accept="image/*" onChange={(event) => handleImageChange(event)} />{imagePreview && <Image src={imagePreview} alt="Category logo preview" width={96} height={96} unoptimized className="mt-2 h-24 w-24 rounded-lg border object-cover" />}</div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => closeSheet(false)} disabled={saving}>Discard</Button>
              <Button onClick={() => void handleSave()} disabled={saving}>{saving ? "Saving…" : editingId ? "Update Category" : "Save Category"}</Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </Card>
  )
}

