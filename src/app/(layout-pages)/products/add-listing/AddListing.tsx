"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Image from "next/image"
import { toast } from "sonner"
import { AtSign, Facebook, Globe, Instagram, Linkedin, LoaderCircle, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Category = { _id: string; name: string; slug: string }
type NamedOption = { name: string }
type ListingForm = {
    title: string
    description: string
    category: string
    phone: string
    email: string
    address: { state: string; district: string; pincode: string }
    socialMedia: { facebook: string; instagram: string; twitter: string; linkedin: string; website: string }
}

const initialForm: ListingForm = {
    title: "",
    description: "",
    category: "",
    phone: "",
    email: "",
    address: { state: "", district: "", pincode: "" },
    socialMedia: { facebook: "", instagram: "", twitter: "", linkedin: "", website: "" },
}
const requiredMark = <span className="text-destructive">*</span>

export default function AddListing() {
    const [form, setForm] = useState<ListingForm>(initialForm)
    const [categories, setCategories] = useState<Category[]>([])
    const [states, setStates] = useState<NamedOption[]>([])
    const [districts, setDistricts] = useState<NamedOption[]>([])
    const [images, setImages] = useState<File[]>([])
    const [imagePreviews, setImagePreviews] = useState<string[]>([])
    const [optionsLoading, setOptionsLoading] = useState(true)
    const [districtsLoading, setDistrictsLoading] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        let active = true
        fetch("/api/v1/products/form-options", { cache: "no-store" })
            .then(async (response) => {
                const data = await response.json()
                if (!response.ok || !data.success) throw new Error(data.message || "Could not load listing options.")
                if (active) {
                    setCategories(data.categories || [])
                    setStates(data.states || [])
                }
            })
            .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not load listing options."))
            .finally(() => { if (active) setOptionsLoading(false) })
        return () => { active = false }
    }, [])

    useEffect(() => {
        const previews = images.map((file) => URL.createObjectURL(file))
        setImagePreviews(previews)
        return () => previews.forEach((preview) => URL.revokeObjectURL(preview))
    }, [images])

    const updateField = (field: "title" | "description" | "category" | "phone" | "email", value: string) => {
        setForm((current) => ({ ...current, [field]: value }))
    }
    const updateAddress = (field: keyof ListingForm["address"], value: string) => {
        setForm((current) => ({ ...current, address: { ...current.address, [field]: value } }))
    }
    const updateSocial = (field: keyof ListingForm["socialMedia"], value: string) => {
        setForm((current) => ({ ...current, socialMedia: { ...current.socialMedia, [field]: value } }))
    }

    const handleStateChange = async (state: string) => {
        setForm((current) => ({ ...current, address: { ...current.address, state, district: "" } }))
        setDistricts([])
        if (!state) return
        setDistrictsLoading(true)
        try {
            const response = await fetch(`/api/v1/products/form-options?state=${encodeURIComponent(state)}`, { cache: "no-store" })
            const data = await response.json()
            if (!response.ok || !data.success) throw new Error(data.message || "Could not load districts.")
            setDistricts(data.districts || [])
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not load districts.")
        } finally {
            setDistrictsLoading(false)
        }
    }

    const selectImages = (files: FileList | null) => {
        if (!files) return
        const selected = Array.from(files).slice(0, 1)
        if (selected.some((file) => !file.type.startsWith("image/"))) return toast.error("Choose image files only.")
        if (selected.some((file) => file.size > 5 * 1024 * 1024)) return toast.error("Each image must be 5 MB or smaller.")
        setImages(selected)
    }

    const resetForm = () => {
        setForm(initialForm)
        setImages([])
        setDistricts([])
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!form.title.trim()) return toast.error("Business name is required.")
        if (!form.description.trim()) return toast.error("Description is required.")
        if (!form.category) return toast.error("Choose a category.")
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return toast.error("Enter a valid email address.")
        if (form.phone.trim().length < 6) return toast.error("Phone number must contain at least 6 characters.")
        if (!form.address.state) return toast.error("Choose a state.")
        if (!form.address.district) return toast.error("Choose a district.")
        if (form.address.pincode.trim().length < 3) return toast.error("Pincode must contain at least 3 characters.")

        setSubmitting(true)
        try {
            const payload = new FormData()
            payload.set("title", form.title.trim())
            payload.set("description", form.description.trim())
            payload.set("category", form.category)
            payload.set("email", form.email.trim())
            payload.set("phone", form.phone.trim())
            payload.set("address", JSON.stringify({
                state: form.address.state,
                district: form.address.district,
                pincode: form.address.pincode.trim(),
            }))
            payload.set("socialMedia", JSON.stringify(form.socialMedia))
            if (images[0]) payload.set("image", images[0])

            const response = await fetch("/api/v1/products", { method: "POST", body: payload, credentials: "same-origin" })
            const data = await response.json().catch(() => ({}))
            if (!response.ok || !data.success) {
                if (response.status === 401) toast.error("Your session expired. Sign in and try again.")
                else toast.error(data.message || "Could not create the listing.")
                return
            }
            toast.success("Listing submitted for review.")
            resetForm()
        } catch {
            toast.error("Could not create the listing. Please try again.")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-semibold">Add New Listing</h2>
                    <p className="text-sm text-muted-foreground">Create and manage your product listings</p>
                </div>
                <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={resetForm} disabled={submitting}>Discard</Button>
                    <Button type="submit" disabled={submitting}>{submitting && <LoaderCircle className="mr-2 size-4 animate-spin" />}{submitting ? "Submitting…" : "Add Listing"}</Button>
                </div>
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <CardHeader><CardTitle>General Information</CardTitle></CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-2">
                            <div className="min-w-0 space-y-2"><Label htmlFor="business-name">Business Name {requiredMark}</Label><Input id="business-name" required maxLength={160} value={form.title} onChange={(event) => updateField("title", event.target.value)} placeholder="Enter business name" /></div>
                            <div className="min-w-0 space-y-2"><Label htmlFor="listing-category">Category {requiredMark}</Label><Select value={form.category} onValueChange={(value) => updateField("category", value)} disabled={optionsLoading}><SelectTrigger id="listing-category"><SelectValue placeholder={optionsLoading ? "Loading categories…" : "Select category"} /></SelectTrigger><SelectContent>{categories.map((category) => <SelectItem key={category._id} value={category._id}>{category.name}</SelectItem>)}</SelectContent></Select>{!optionsLoading && categories.length === 0 && <p className="text-sm text-destructive">No active categories are available.</p>}</div>
                            <div className="space-y-2 md:col-span-2"><Label htmlFor="listing-description">Description {requiredMark}</Label><Textarea id="listing-description" required rows={4} maxLength={5000} value={form.description} onChange={(event) => updateField("description", event.target.value)} placeholder="Enter a description for your business" /></div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader><CardTitle>Address</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(3,minmax(0,1fr))]">
                                <div className="min-w-0 space-y-2"><Label htmlFor="listing-state">State {requiredMark}</Label><Select value={form.address.state} onValueChange={handleStateChange} disabled={optionsLoading}><SelectTrigger id="listing-state" className="w-full min-w-0"><SelectValue placeholder={optionsLoading ? "Loading…" : "Select state"} /></SelectTrigger><SelectContent>{states.map((state) => <SelectItem key={state.name} value={state.name}>{state.name}</SelectItem>)}</SelectContent></Select></div>
                                <div className="min-w-0 space-y-2"><Label htmlFor="listing-district">District {requiredMark}</Label><Select value={form.address.district} onValueChange={(value) => updateAddress("district", value)} disabled={!form.address.state || districtsLoading}><SelectTrigger id="listing-district" className="w-full min-w-0"><SelectValue placeholder={districtsLoading ? "Loading…" : "Select district"} /></SelectTrigger><SelectContent>{districts.map((district) => <SelectItem key={district.name} value={district.name}>{district.name}</SelectItem>)}</SelectContent></Select></div>
                                <div className="min-w-0 space-y-2"><Label htmlFor="listing-pincode">PIN Code {requiredMark}</Label><Input id="listing-pincode" className="w-full min-w-0" required inputMode="numeric" maxLength={12} value={form.address.pincode} onChange={(event) => updateAddress("pincode", event.target.value)} placeholder="123456" /></div>
                            </div>
                        </CardContent>
                    </Card>

                    <ProductImageUploader imagePreviews={imagePreviews} onChoose={selectImages} onRemove={(index) => setImages((current) => current.filter((_, imageIndex) => imageIndex !== index))} />
                </div>
                <div className="space-y-6">
                    <Card>
                        <CardHeader><CardTitle>Contact Info</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2"><Label htmlFor="listing-phone">Phone Number {requiredMark}</Label><Input id="listing-phone" required type="tel" autoComplete="tel" value={form.phone} onChange={(event) => updateField("phone", event.target.value)} placeholder="123-456-7890" /></div>
                            <div className="space-y-2"><Label htmlFor="listing-email">Email {requiredMark}</Label><Input id="listing-email" required type="email" autoComplete="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} placeholder="user@example.com" /></div>

                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>Social Links</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <SocialField label="Facebook" icon={<Facebook className="size-4" />} value={form.socialMedia.facebook} onChange={(value) => updateSocial("facebook", value)} placeholder="https://facebook.com/your-page" />
                            <SocialField label="Instagram" icon={<Instagram className="size-4" />} value={form.socialMedia.instagram} onChange={(value) => updateSocial("instagram", value)} placeholder="https://instagram.com/your-page" />
                            <SocialField label="X / Twitter" icon={<AtSign className="size-4" />} value={form.socialMedia.twitter} onChange={(value) => updateSocial("twitter", value)} placeholder="https://x.com/your-page" />
                            <SocialField label="LinkedIn" icon={<Linkedin className="size-4" />} value={form.socialMedia.linkedin} onChange={(value) => updateSocial("linkedin", value)} placeholder="https://linkedin.com/company/your-page" />
                            <SocialField label="Website" icon={<Globe className="size-4" />} value={form.socialMedia.website} onChange={(value) => updateSocial("website", value)} placeholder="https://example.com" />

                        </CardContent>
                    </Card>
                </div>
            </div>
        </form>
    )
}

function SocialField({ label, icon, value, onChange, placeholder }: { label: string; icon: React.ReactNode; value: string; onChange: (value: string) => void; placeholder: string }) {
    const id = `social-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`
    return <div className="space-y-2"><Label htmlFor={id} className="flex items-center gap-2">{icon}{label}</Label><Input id={id} type="url" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></div>
}

function ProductImageUploader({ imagePreviews, onChoose, onRemove }: { imagePreviews: string[]; onChoose: (files: FileList | null) => void; onRemove: (index: number) => void }) {
    const inputRef = useRef<HTMLInputElement | null>(null)
    return <Card>
        <CardHeader><CardTitle>Brand Logo</CardTitle></CardHeader>
        <CardContent className="space-y-4">
            <div onClick={() => inputRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); onChoose(event.dataTransfer.files) }} className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed p-10 text-center text-sm text-muted-foreground hover:bg-muted/40">
                <Upload className="mb-2 size-6" /><p>Drag &amp; drop Logo here or <span className="font-medium text-primary">click to upload</span></p>
                <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(event) => { onChoose(event.target.files); event.currentTarget.value = "" }} />
            </div>
            {imagePreviews.length > 0 && <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{imagePreviews.map((src, index) => <div key={`${src}-${index}`} className="group relative aspect-square overflow-hidden rounded-md border"><Image src={src} alt={`Brand logo preview ${index + 1}`} width={240} height={240} unoptimized className="h-full w-full object-cover" /><Button type="button" size="icon" variant="destructive" aria-label={`Remove logo ${index + 1}`} className="absolute right-2 top-2 h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => onRemove(index)}><Trash2 className="size-4" /></Button></div>)}</div>}
        </CardContent>
    </Card>
}
