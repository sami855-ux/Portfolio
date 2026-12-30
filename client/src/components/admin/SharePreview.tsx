interface SharePreviewProps {
  title: string
  description: string
  image?: string
}

export function SharePreview({ title, description, image }: SharePreviewProps) {
  return (
    <div aria-label="How your link looks when shared" className="max-w-sm border-l-2 border-emerald-400 pl-4">
      <p className="text-xs text-emerald-400">{window.location.host}</p>
      <p className="mt-1 line-clamp-2 break-words text-sm font-semibold">{title}</p>
      <p className="mt-0.5 line-clamp-3 break-words text-[13px] leading-relaxed text-muted-foreground">{description}</p>
      {image && <img src={image} alt="" className="mt-3 aspect-[1200/630] w-full rounded-md object-cover" />}
    </div>
  )
}
