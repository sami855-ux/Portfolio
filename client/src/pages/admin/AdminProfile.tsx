import { useRef, useState } from "react"
import { ExternalLink, FileText, Loader2, Trash2, Upload, UserRound } from "lucide-react"
import { toast } from "sonner"

import { Field, IconButton, PageHeader, PageLoader, Panel, SaveButton } from "@/components/admin/kit"
import { SharePreview } from "@/components/admin/SharePreview"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useProfileSettingsQuery, useUpdateProfileSettingsMutation } from "@/hooks/usePortfolioQueries"
import { errorMessage } from "@/lib/adminRecords"
import { uploadCV, uploadImage } from "@/lib/api"
import type { ProfileSettings } from "@/types/api"

type UploadKind = "avatar" | "cv" | "share"

const UPLOAD_FIELD = { avatar: "avatar_url", cv: "resume_url", share: "share_image" } as const

export default function AdminProfile() {
  const { data: saved } = useProfileSettingsQuery()
  const mutation = useUpdateProfileSettingsMutation()
  const [edits, setEdits] = useState<Partial<ProfileSettings>>({})
  const [uploading, setUploading] = useState<UploadKind | null>(null)
  const avatarInput = useRef<HTMLInputElement>(null)
  const cvInput = useRef<HTMLInputElement>(null)
  const shareInput = useRef<HTMLInputElement>(null)

  if (!saved) return <PageLoader />

  const profile: ProfileSettings = { ...saved, ...edits }
  const dirty = (Object.keys(edits) as (keyof ProfileSettings)[]).some((key) => (edits[key] ?? "") !== (saved[key] ?? ""))
  const defaultShareTitle = `${profile.full_name} | ${profile.hero_title}`
  const update = (changes: Partial<ProfileSettings>) => setEdits((current) => ({ ...current, ...changes }))

  const upload = async (kind: UploadKind, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    setUploading(kind)
    const result =
      kind === "cv"
        ? await uploadCV(file, "portfolio/documents")
        : await uploadImage(file, "portfolio-images", kind === "avatar" ? "avatars" : "share")
    setUploading(null)

    if (!result.success || !result.url) {
      toast.error(result.error || "Upload failed")
      return
    }
    update({ [UPLOAD_FIELD[kind]]: result.url })
    toast.success("Uploaded. Save to publish it.")
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      const result = await mutation.mutateAsync(profile)
      if (!result.success) throw new Error(result.error)
      setEdits({})
      toast.success("Profile saved")
    } catch (error) {
      toast.error(errorMessage(error, "Could not save your profile"))
    }
  }

  return (
    <form onSubmit={save} className="space-y-8">
      <PageHeader
        title="Profile"
        description="Your name, bio and contact details across the site."
        actions={
          <SaveButton saving={mutation.isPending} disabled={!dirty}>
            Save changes
          </SaveButton>
        }
      />

      <Panel title="Photo and CV" bodyClassName="grid gap-6 space-y-0 xl:grid-cols-2">
        <div className="flex gap-4">
          <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="Your profile" className="size-full object-cover" />
            ) : (
              <UserRound className="size-6" />
            )}
          </span>
          <div className="min-w-0 flex-1 space-y-3">
            <input
              ref={avatarInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(event) => upload("avatar", event)}
              className="hidden"
              aria-label="Upload profile photo"
            />
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading === "avatar"}
                onClick={() => avatarInput.current?.click()}
                className="cursor-pointer"
              >
                {uploading === "avatar" ? <Loader2 className="animate-spin" /> : <Upload />} Upload photo
              </Button>
              {profile.avatar_url && (
                <IconButton label="Remove photo" icon={Trash2} danger onClick={() => update({ avatar_url: "" })} />
              )}
            </div>
            <Input
              aria-label="Photo URL"
              value={profile.avatar_url ?? ""}
              onChange={(event) => update({ avatar_url: event.target.value })}
              placeholder="Or paste an image URL"
            />
          </div>
        </div>

        <div className="flex gap-4">
          <span className="flex size-20 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <FileText className="size-6" />
          </span>
          <div className="min-w-0 flex-1 space-y-3">
            <input
              ref={cvInput}
              type="file"
              onChange={(event) => upload("cv", event)}
              className="hidden"
              aria-label="Upload CV file"
            />
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading === "cv"}
                onClick={() => cvInput.current?.click()}
                className="cursor-pointer"
              >
                {uploading === "cv" ? <Loader2 className="animate-spin" /> : <Upload />} Upload CV
              </Button>
              {profile.resume_url && (
                <>
                  <Button asChild variant="ghost" size="sm">
                    <a href={profile.resume_url} target="_blank" rel="noreferrer">
                      Open <ExternalLink />
                    </a>
                  </Button>
                  <IconButton label="Remove CV" icon={Trash2} danger onClick={() => update({ resume_url: "" })} />
                </>
              )}
            </div>
            <Input
              aria-label="CV URL"
              value={profile.resume_url ?? ""}
              onChange={(event) => update({ resume_url: event.target.value })}
              placeholder="Or paste a Google Drive or PDF link"
            />
          </div>
        </div>
      </Panel>

      <Panel title="About you">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Full name" required>
            <Input required value={profile.full_name} onChange={(event) => update({ full_name: event.target.value })} />
          </Field>
          <Field label="Headline" required>
            <Input required value={profile.hero_title} onChange={(event) => update({ hero_title: event.target.value })} />
          </Field>
        </div>
        <Field label="Short intro" hint="The line under your headline on the home page.">
          <Input value={profile.hero_description} onChange={(event) => update({ hero_description: event.target.value })} />
        </Field>
        <Field label="Bio">
          <Textarea rows={5} value={profile.about_bio} onChange={(event) => update({ about_bio: event.target.value })} />
        </Field>
      </Panel>

      <Panel title="Contact" bodyClassName="grid gap-5 space-y-0 md:grid-cols-3">
        <Field label="Email" required>
          <Input required type="email" value={profile.email} onChange={(event) => update({ email: event.target.value })} />
        </Field>
        <Field label="Phone">
          <Input type="tel" value={profile.phone ?? ""} onChange={(event) => update({ phone: event.target.value })} />
        </Field>
        <Field label="Location">
          <Input value={profile.location ?? ""} onChange={(event) => update({ location: event.target.value })} />
        </Field>
      </Panel>

      <Panel
        title="Link preview"
        description="What people see when you share your site on LinkedIn or Telegram. Project links use the project's own title and cover photo."
      >
        <Field label="Title">
          <Input
            value={profile.site_title ?? ""}
            maxLength={120}
            onChange={(event) => update({ site_title: event.target.value })}
            placeholder={defaultShareTitle}
          />
        </Field>
        <Field label="Description">
          <Textarea
            rows={2}
            value={profile.site_description ?? ""}
            maxLength={300}
            onChange={(event) => update({ site_description: event.target.value })}
            placeholder={profile.hero_description}
          />
        </Field>
        <Field label="Image" group hint="1200 by 630 pixels works best. Without one, your profile photo is used.">
          <div className="flex items-center gap-1">
            <input
              ref={shareInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(event) => upload("share", event)}
              className="hidden"
              aria-label="Upload link preview image"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading === "share"}
              onClick={() => shareInput.current?.click()}
              className="cursor-pointer"
            >
              {uploading === "share" ? <Loader2 className="animate-spin" /> : <Upload />} Upload image
            </Button>
            {profile.share_image && (
              <IconButton label="Remove image" icon={Trash2} danger onClick={() => update({ share_image: "" })} />
            )}
          </div>
        </Field>
        <SharePreview
          title={profile.site_title?.trim() || defaultShareTitle}
          description={profile.site_description?.trim() || profile.hero_description}
          image={profile.share_image || profile.avatar_url}
        />
      </Panel>
    </form>
  )
}
