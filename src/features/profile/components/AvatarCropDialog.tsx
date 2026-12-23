import { Loader2 } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

/** On-screen crop square, and the size of the saved file. */
const VIEW = 256
const OUT = 256
const MAX_ZOOM = 3
/** In px, not rem: the crop maths is in px, so a larger root font must not grow the box. */
const BOX = { width: VIEW, height: VIEW }
/** Aim for ~20-30 KB; the bucket refuses anything over 100 KB. */
const TARGET_BYTES = 40_000

type AvatarCropDialogProps = {
  file: File | null
  open: boolean
  onOpenChange: (open: boolean) => void
  saving: boolean
  onSave: (blob: Blob) => void
  /** Circle for people, rounded square for classrooms. The saved file is square either way. */
  shape?: 'circle' | 'square'
  title?: string
}

export function AvatarCropDialog({
  file,
  open,
  onOpenChange,
  saving,
  onSave,
  shape = 'circle',
  title = 'Crop your photo',
}: AvatarCropDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <DialogDescription>Drag to move it, use the slider to zoom.</DialogDescription>
        </DialogHeader>
        {file && (
          <Cropper
            key={file.name + String(file.size)}
            file={file}
            saving={saving}
            onSave={onSave}
            rounded={shape === 'circle' ? 'rounded-full' : 'rounded-2xl'}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

type Point = { x: number; y: number }

function Cropper({
  file,
  saving,
  onSave,
  rounded,
}: {
  file: File
  saving: boolean
  onSave: (blob: Blob) => void
  rounded: string
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 })
  const [error, setError] = useState<string | null>(null)
  const drag = useRef<{ start: Point; from: Point } | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
    }
    img.onerror = () => {
      setFailed(true)
    }
    img.src = url
    return () => {
      // Detach first: revoking the URL makes a load still in flight fail, and that stale
      // error must not mark the file as unreadable (StrictMode runs this effect twice).
      img.onload = null
      img.onerror = null
      URL.revokeObjectURL(url)
    }
  }, [file])

  if (failed)
    return (
      <p className="text-sm text-destructive">
        {/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
          ? "HEIC photos can't be opened here. Pick a JPG or PNG, or change your camera to save JPG."
          : "That file isn't an image we can open. Try a JPG or PNG."}
      </p>
    )
  if (!image) return <div className={cn('mx-auto animate-pulse bg-muted', rounded)} style={BOX} />

  // "cover" scale fills the square; zoom multiplies it.
  const scale = Math.max(VIEW / image.naturalWidth, VIEW / image.naturalHeight) * zoom
  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale
  const clamp = (p: Point): Point => ({
    x: Math.min(0, Math.max(VIEW - width, p.x)),
    y: Math.min(0, Math.max(VIEW - height, p.y)),
  })
  // Centred by default; offset is the image's top-left inside the square.
  const pos = clamp({ x: (VIEW - width) / 2 + offset.x, y: (VIEW - height) / 2 + offset.y })

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { start: { x: e.clientX, y: e.clientY }, from: offset }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const next = {
      x: d.from.x + e.clientX - d.start.x,
      y: d.from.y + e.clientY - d.start.y,
    }
    // Store the clamped offset so the image never leaves a gap.
    const clamped = clamp({ x: (VIEW - width) / 2 + next.x, y: (VIEW - height) / 2 + next.y })
    setOffset({ x: clamped.x - (VIEW - width) / 2, y: clamped.y - (VIEW - height) / 2 })
  }
  const onPointerUp = () => {
    drag.current = null
  }

  const save = async () => {
    setError(null)
    const canvas = document.createElement('canvas')
    canvas.width = OUT
    canvas.height = OUT
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingQuality = 'high'
    const ratio = OUT / VIEW
    ctx.drawImage(image, pos.x * ratio, pos.y * ratio, width * ratio, height * ratio)
    const encode = (quality: number) =>
      new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/webp', quality)
      })
    let blob = await encode(0.82)
    if (blob && blob.size > TARGET_BYTES) blob = await encode(0.65)
    if (blob?.type !== 'image/webp') {
      setError("This browser can't save WebP images. Try Chrome or Firefox.")
      return
    }
    onSave(blob)
  }

  return (
    <div className="space-y-5">
      <div
        className={cn(
          'relative mx-auto cursor-grab touch-none overflow-hidden bg-muted select-none active:cursor-grabbing',
          rounded,
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={BOX}
      >
        <img
          src={image.src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none"
          style={{ left: pos.x, top: pos.y, width, height }}
        />
      </div>
      <label className="flex items-center gap-3 text-sm text-muted-foreground">
        Zoom
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          onChange={(e) => {
            setZoom(Number(e.target.value))
          }}
          className="flex-1 accent-primary"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button onClick={() => void save()} disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          Use photo
        </Button>
      </DialogFooter>
    </div>
  )
}
