// The local CMS editor (/__cms, dev server only), built with shadcn/ui. Talks to the API in cms/plugin.ts.
import "./index.css"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { ArrowDown, ArrowUp, ChevronRight, Eye, EyeOff, Plus, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/cms/ui/components/ui/button"
import { Input } from "@/cms/ui/components/ui/input"
import { Textarea } from "@/cms/ui/components/ui/textarea"
import { Label } from "@/cms/ui/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/cms/ui/components/ui/card"
import { Badge } from "@/cms/ui/components/ui/badge"
import { Separator } from "@/cms/ui/components/ui/separator"
import { ScrollArea } from "@/cms/ui/components/ui/scroll-area"
import { Toaster } from "@/cms/ui/components/ui/sonner"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/cms/ui/components/ui/alert-dialog"

type Json = string | number | boolean | null | Json[] | { [k: string]: Json }
type Obj = { [k: string]: Json }
const H = { "x-cms": "1" }
const LONG = /^(description|intro|availability|subtitle|summary|paragraphs|body|text|question)$/
// set up by the page's design, not to be typed over
const FIXED = /^(slug|id|type|theme|titleLines|hidden|tone|embed)$/
const TYPES: Record<string, string> = { learnings: "What I learned", metrics: "Results", gallery: "Pictures", steps: "Steps", goals: "Key points", split: "Text and pictures", solutions: "Solutions", proscons: "Pros and cons", hmw: "How might we" }
const HINTS: Record<string, string> = {
  meta: "The browser tab title and the description search engines and link previews show.",
  links: "Used everywhere: top bar, About and footer. Leave the resume empty to hide its link.",
  hero: 'The first screen. "title" is the short headline above the drawing (about 22 letters fit on a phone). A tap on it moves on to the next of the thoughts, then back to the title. The status, lead, accent, location and now make the small text; previously is not shown. The subtitle sits beside "Selected work".',
  projects: "The project cards. Image: the screenshot shown on the cover (a path in /public or an upload). Cover: its headline, background and ink colours; frame is window or phone. Link: the case-study page. Hidden takes the card off the landing page and removes its case-study page.",
  about: "The About text. Its first sentence is the large hello. The LinkedIn and email links after it come from Links.",
  experience: "The experience list under About, newest first. Company, role and dates are shown; the initial and summary are not.",
  footer: "The name after © and the year.",
}
const label = (k: string | number) => (typeof k === "number" ? `#${k + 1}` : k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " "))
const isObj = (v: Json | undefined): v is Obj => !!v && typeof v === "object" && !Array.isArray(v)
const isDraft = (v: Json | undefined): v is { draft: string } => isObj(v) && "draft" in v // a note about what is still to be written
const unfinished = (v: Json): boolean => isDraft(v) || (v && typeof v === "object" ? Object.values(v).some(unfinished) : false)
const blank = (v: Json): Json => (Array.isArray(v) ? [] : isDraft(v) ? "" : isObj(v) ? Object.fromEntries(Object.keys(v).filter((k) => k !== "hidden").map((k) => [k, FIXED.test(k) ? v[k] : blank(v[k])])) : "")
/** What to call an item in a closed list: its own words, or else the kind of block it is. */
const nameOf = (v: Obj) => {
  const words = ["nav", "heading", "title", "company", "label", "question", "eyebrow", "text", "body", "alt", "image"].map((k) => (isDraft(v[k]) ? v[k].draft : v[k])).find((x) => typeof x === "string" && x) as string | undefined
  const kind = TYPES[String(v.type)]
  return [kind, words].filter(Boolean).join(": ").slice(0, 80) || String(v.type ?? "")
}

function ShowHide({ item, onChange }: { item: Obj; onChange: () => void }) {
  const off = item.hidden === true
  return (
    <Button type="button" variant={off ? "secondary" : "outline"} size="sm" aria-label={off ? "Hidden. Show this on the site" : "Shown. Hide this from the site"} onClick={() => { if (off) delete item.hidden; else item.hidden = true; onChange() }}>
      {off ? <EyeOff /> : <Eye />}{off ? "Hidden" : "Shown"}
    </Button>
  )
}

/** A part that opens and closes. Unfinished parts start open. */
function Fold({ title, start, dim, actions, children }: { title: ReactNode; start: boolean; dim?: boolean; actions?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(start)
  return (
    <details open={open} onToggle={(e) => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open) }} className="group/fold rounded-lg border bg-muted/30">
      <summary className="flex cursor-pointer list-none items-center gap-1 p-3 [&::-webkit-details-marker]:hidden">
        <ChevronRight className={"size-4 shrink-0 text-muted-foreground transition-transform" + (open ? " rotate-90" : "")} />
        <span className={"mr-auto min-w-0 truncate font-medium" + (dim ? " text-muted-foreground line-through" : "")}>{title}</span>
        {actions}
      </summary>
      <div className="space-y-3 px-3 pb-3">{children}</div>
    </details>
  )
}

// one confirm dialog for the whole editor
let askRef: (msg: string) => Promise<boolean> = async () => false
function Confirm() {
  const [msg, setMsg] = useState<string | null>(null)
  const done = useRef<(ok: boolean) => void>(() => {})
  useEffect(() => { askRef = (m) => new Promise((ok) => { done.current = ok; setMsg(m) }) }, [])
  const close = (ok: boolean) => { setMsg(null); done.current(ok) }
  return (
    <AlertDialog open={msg !== null} onOpenChange={(o) => !o && close(false)}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>{msg}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel onClick={() => close(false)}>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => close(true)}>Continue</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ImageField({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  const file = useRef<HTMLInputElement>(null)
  const upload = async (f: File) => {
    const r = await fetch("/__cms/api/upload?name=" + encodeURIComponent(f.name), { method: "POST", headers: H, body: f })
    const j = await r.json()
    if (!r.ok) return toast.error(j.error)
    onChange(j.path); toast.success("Uploaded " + j.path)
  }
  return (
    <div className="flex items-center gap-2">
      {value ? <img src={value} alt="" className="h-10 w-14 shrink-0 rounded-md border object-cover" /> : null}
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} />
      <Button type="button" variant="outline" size="sm" onClick={() => file.current?.click()}><Upload />Upload</Button>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
    </div>
  )
}

function Field({ obj, k, onChange, long, path }: { obj: Obj | Json[]; k: string | number; onChange: () => void; long?: boolean; path: string }) {
  const v = (obj as Record<string | number, Json>)[k]
  const [isLong] = useState(() => long || LONG.test(String(k)) || (typeof v === "string" && v.length > 70)) // decided once, so typing never swaps the box
  const set = (nv: Json) => { (obj as Record<string | number, Json>)[k] = nv; onChange() }
  const id = path + "." + k
  if (Array.isArray(v)) return <List arr={v} name={String(k)} onChange={onChange} path={id} />
  if (FIXED.test(String(k)) || typeof v === "boolean" || typeof v === "number") return null
  const picture = path.startsWith("page:") && (k === "media" || k === "cover") && isObj(v)
  if (isObj(v) && (picture || !isDraft(v))) return (
    <Card className="gap-4 py-4">
      <CardHeader className="flex items-center justify-between px-4"><CardTitle className="capitalize">{label(k)}</CardTitle>{picture ? <ShowHide item={v} onChange={onChange} /> : null}</CardHeader>
      <CardContent className="space-y-4 px-4">
        {isDraft(v)
          ? <><p className="text-muted-foreground">Still to add: {v.draft}</p><ImageField id={id} value="" onChange={(image) => set({ image, alt: "", ...("hidden" in v ? { hidden: true } : {}) })} /></>
          : Object.keys(v).map((c) => <Field key={c} obj={v} k={c} onChange={onChange} path={id} />)}
      </CardContent>
    </Card>
  )
  const text = isDraft(v) ? "" : String(v ?? "")
  const hint = isDraft(v) ? "Still to write: " + v.draft : undefined
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="capitalize text-muted-foreground">{label(k)}</Label>
      {k === "image" ? <ImageField id={id} value={text} onChange={set} />
        : isLong ? <Textarea id={id} value={text} placeholder={hint} onChange={(e) => set(e.target.value)} />
        : <Input id={id} value={text} placeholder={hint} onChange={(e) => set(e.target.value)} />}
    </div>
  )
}

function List({ arr, name, onChange, path }: { arr: Json[]; name: string; onChange: () => void; path: string }) {
  const move = (i: number, j: number) => { arr.splice(j, 0, ...arr.splice(i, 1)); onChange() }
  const study = path.startsWith("page:")
  const items = (
    <>
        {arr.map((item, i) => {
          const obj = isObj(item) ? item : null
          return (
            <Fold key={i} start={!study || unfinished(item)} dim={obj?.hidden === true} title={(obj && nameOf(obj)) || `#${i + 1}`} actions={
              <>
                {study && unfinished(item) ? <Badge variant="outline">Unfinished</Badge> : null}
                {obj && (study || name === "projects" || name === "experience") ? <ShowHide item={obj} onChange={onChange} /> : null}
                <Button type="button" variant="ghost" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Move down" disabled={i === arr.length - 1} onClick={() => move(i, i + 1)}><ArrowDown /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Remove" onClick={async () => { if (await askRef("This removes the item for good once you save. To take it off the site but keep it, use Hidden instead.")) { arr.splice(i, 1); onChange() } }}><Trash2 /></Button>
              </>
            }>
              {obj
                ? Object.keys(obj).map((c) => <Field key={c} obj={obj} k={c} onChange={onChange} path={`${path}.${i}`} />)
                : <Field obj={arr} k={i} onChange={onChange} long={LONG.test(name)} path={path} />}
            </Fold>
          )
        })}
        {name === "sections" || name === "blocks" ? null : <Button type="button" variant="outline" size="sm" onClick={() => { arr.push(arr.length ? blank(arr[arr.length - 1]) : ""); onChange() }}><Plus />Add</Button>}
    </>
  )
  // case studies nest several levels deep, so their lists go without a frame of their own
  if (study) return <div className="space-y-2">{/^(items|rows|blocks)$/.test(name) ? null : <p className="font-medium capitalize">{label(name)}</p>}{items}</div>
  return (
    <Card className="gap-4 py-4">
      <CardHeader className="px-4"><CardTitle className="capitalize">{label(name)}</CardTitle></CardHeader>
      <CardContent className="space-y-4 px-4">{items}</CardContent>
    </Card>
  )
}

function App() {
  const [all, setAll] = useState<{ site: Obj; studies: { cases: Obj[] } } | null>(null)
  const [view, setView] = useState("meta")
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [, bump] = useState(0)
  const [url, setUrl] = useState("/")
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => { fetch("/__cms/api/content").then((r) => r.json()).then(setAll) }, [])
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault() }
    addEventListener("beforeunload", warn); return () => removeEventListener("beforeunload", warn)
  }, [dirty])

  const touch = () => { setDirty(true); bump((n) => n + 1) }
  const go = (id: string) => { setView(id); setUrl(id.startsWith("page:") ? `/work/${id.slice(5)}.html` : "/") }
  const save = async () => {
    setSaving(true)
    const r = await fetch("/__cms/api/content", { method: "PUT", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify(all) })
    const j = await r.json().catch(() => ({}))
    setSaving(false)
    if (!r.ok) return toast.error("Not saved: " + (j.error || r.status))
    setDirty(false); toast.success("Saved")
    setTimeout(() => frame.current?.contentWindow?.location.reload(), 400)
  }
  const saveRef = useRef(save); saveRef.current = save
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); saveRef.current() } }
    addEventListener("keydown", key); return () => removeEventListener("keydown", key)
  }, [])

  if (!all) return <p className="p-6 text-muted-foreground">Loading…</p>
  const data = all.site, study = all.studies.cases.find((c) => "page:" + c.slug === view)
  const section = study ?? data[view]
  const removed = study && (data.projects as Obj[]).some((p) => p.hidden && p.href === `/work/${study.slug}.html`)
  const NavItem = ({ id, text }: { id: string; text: string }) => (
    <Button variant={view === id ? "secondary" : "ghost"} aria-current={view === id} className="h-auto w-full justify-start whitespace-normal py-2 text-left capitalize" onClick={() => go(id)}>{text}</Button>
  )

  return (
    <div className="grid h-screen grid-cols-[200px_minmax(380px,1fr)_minmax(360px,1.1fr)] bg-muted/40 text-sm">
      <nav aria-label="Sections" className="border-r bg-background">
        <ScrollArea className="h-full p-3">
          <h1 className="mb-3 px-3 pt-2 text-base font-semibold">Site editor</h1>
          {Object.keys(data).map((k) => <NavItem key={k} id={k} text={label(k)} />)}
          <Separator className="my-3" />
          <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">Case studies</p>
          {all.studies.cases.map((c) => <NavItem key={String(c.slug)} id={"page:" + c.slug} text={String(c.slug).replace(/-/g, " ")} />)}
        </ScrollArea>
      </nav>

      <main className="overflow-auto">
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b bg-background/95 px-6 py-3 backdrop-blur">
          <h2 className="mr-auto text-base font-semibold capitalize">{study ? "Case study: " + view.slice(5).replace(/-/g, " ") : label(view)}</h2>
          {dirty ? <Badge variant="secondary">Unsaved changes</Badge> : null}
          <Button onClick={save} disabled={!dirty || saving}>{saving ? "Saving…" : "Save"}</Button>
        </div>
        <div key={view} className="space-y-4 p-6 pb-24">
          {study
            ? <p className="text-muted-foreground">{removed ? "This project is hidden under Projects, so it has no page right now. " : ""}Click Shown or Hidden to take an area off the page or bring it back, then Save. Parts marked Unfinished still need your words or a picture.</p>
            : HINTS[view] ? <p className="text-muted-foreground">{HINTS[view]}</p> : null}
          {Array.isArray(section)
            ? <List arr={section} name={view} onChange={touch} path={view} />
            : Object.keys(section as Obj).map((k) => <Field key={k} obj={section as Obj} k={k} onChange={touch} path={view} />)}
        </div>
      </main>

      <aside className="flex flex-col border-l bg-background">
        <div className="flex items-center gap-2 border-b px-3 py-2">
          <Label htmlFor="preview-url" className="text-xs text-muted-foreground">Preview</Label>
          <Input id="preview-url" className="h-8 text-xs" defaultValue={url} key={url} onKeyDown={(e) => e.key === "Enter" && setUrl(e.currentTarget.value)} />
        </div>
        <iframe ref={frame} src={url} title="Site preview" className="w-full flex-1 border-0" />
      </aside>
      <Confirm />
      <Toaster position="bottom-left" />
    </div>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
