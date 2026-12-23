// The local CMS editor (/__cms, dev server only), built with shadcn/ui. Talks to the API in cms/plugin.ts.
import "./index.css"
import { useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from "lucide-react"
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
const LONG = /^(description|intro|availability|subtitle|summary|paragraphs)$/
const HINTS: Record<string, string> = {
  meta: "The browser tab title and the description search engines and link previews show.",
  links: "Used everywhere: top bar, About and footer. Leave the resume empty to hide its link.",
  hero: 'The first screen. "title" is the short headline above the drawing (about 22 letters fit on a phone). A tap on it moves on to the next of the thoughts, then back to the title. The status, lead, accent, location and now make the small text; previously is not shown. The subtitle sits beside "Selected work".',
  projects: "The project cards. Image: the screenshot shown on the cover (a path in /public or an upload). Cover: its headline, background and ink colours; frame is window or phone. Link: the case-study page.",
  about: "The About text. Its first sentence is the large hello. The LinkedIn and email links after it come from Links.",
  experience: "The experience list under About, newest first. Company, role and dates are shown; the initial and summary are not.",
  footer: "The name after © and the year.",
}
const label = (k: string | number) => (typeof k === "number" ? `#${k + 1}` : k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " "))
const blank = (v: Json): Json => (Array.isArray(v) ? [] : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).map((k) => [k, blank(v[k])])) : "")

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
  const set = (nv: Json) => { (obj as Record<string | number, Json>)[k] = nv; onChange() }
  const id = path + "." + k
  if (Array.isArray(v)) return <List arr={v} name={String(k)} onChange={onChange} path={id} />
  if (v && typeof v === "object") return (
    <Card className="gap-4 py-4">
      <CardHeader className="px-4"><CardTitle className="capitalize">{label(k)}</CardTitle></CardHeader>
      <CardContent className="space-y-4 px-4">{Object.keys(v).map((c) => <Field key={c} obj={v} k={c} onChange={onChange} path={id} />)}</CardContent>
    </Card>
  )
  const text = String(v ?? "")
  const isLong = long || LONG.test(String(k)) || text.length > 70
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="capitalize text-muted-foreground">{label(k)}</Label>
      {k === "image" ? <ImageField id={id} value={text} onChange={set} />
        : isLong ? <Textarea id={id} value={text} onChange={(e) => set(e.target.value)} />
        : <Input id={id} value={text} onChange={(e) => set(e.target.value)} />}
    </div>
  )
}

function List({ arr, name, onChange, path }: { arr: Json[]; name: string; onChange: () => void; path: string }) {
  const move = (i: number, j: number) => { arr.splice(j, 0, ...arr.splice(i, 1)); onChange() }
  return (
    <Card className="gap-4 py-4">
      <CardHeader className="px-4"><CardTitle className="capitalize">{label(name)}</CardTitle></CardHeader>
      <CardContent className="space-y-4 px-4">
        {arr.map((item, i) => (
          <div key={i} className="space-y-3 rounded-lg border bg-muted/30 p-3">
            <div className="flex items-center gap-1">
              <span className="mr-auto text-xs font-medium text-muted-foreground">#{i + 1}</span>
              <Button type="button" variant="ghost" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp /></Button>
              <Button type="button" variant="ghost" size="icon" aria-label="Move down" disabled={i === arr.length - 1} onClick={() => move(i, i + 1)}><ArrowDown /></Button>
              <Button type="button" variant="ghost" size="icon" aria-label="Remove" onClick={async () => { if (await askRef("This removes the item. You can still leave without saving.")) { arr.splice(i, 1); onChange() } }}><Trash2 /></Button>
            </div>
            {item && typeof item === "object" && !Array.isArray(item)
              ? Object.keys(item).map((c) => <Field key={c} obj={item} k={c} onChange={onChange} path={`${path}.${i}`} />)
              : <Field obj={arr} k={i} onChange={onChange} long={LONG.test(name)} path={path} />}
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => { arr.push(arr.length ? blank(arr[arr.length - 1]) : ""); onChange() }}><Plus />Add</Button>
      </CardContent>
    </Card>
  )
}

function App() {
  const [data, setData] = useState<Obj | null>(null)
  const [pages, setPages] = useState<string[]>([])
  const [view, setView] = useState("meta")
  const [html, setHtml] = useState("")
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [, bump] = useState(0)
  const [url, setUrl] = useState("/")
  const frame = useRef<HTMLIFrameElement>(null)
  const isPage = view.startsWith("page:")

  const loadContent = async () => setData(await (await fetch("/__cms/api/content")).json())
  useEffect(() => { loadContent(); fetch("/__cms/api/pages").then((r) => r.json()).then(setPages) }, [])
  useEffect(() => {
    if (!isPage) return
    const name = view.slice(5)
    fetch("/__cms/api/page?name=" + encodeURIComponent(name)).then((r) => r.text()).then(setHtml)
    setUrl("/work/" + name)
  }, [view, isPage])
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault() }
    addEventListener("beforeunload", warn); return () => removeEventListener("beforeunload", warn)
  }, [dirty])

  const touch = () => { setDirty(true); bump((n) => n + 1) }
  // content sections share one Save; crossing to or from a case-study page drops unsaved edits
  const go = async (id: string) => {
    if (dirty && (isPage || id.startsWith("page:"))) {
      if (!(await askRef("You have unsaved changes. Leaving this page discards them."))) return
      if (!isPage) await loadContent()
      setDirty(false)
    }
    if (!id.startsWith("page:") && url.startsWith("/work/")) setUrl("/")
    setView(id)
  }
  const save = async () => {
    setSaving(true)
    const r = isPage
      ? await fetch("/__cms/api/page?name=" + encodeURIComponent(view.slice(5)), { method: "PUT", headers: H, body: html })
      : await fetch("/__cms/api/content", { method: "PUT", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify(data) })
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

  if (!data) return <p className="p-6 text-muted-foreground">Loading…</p>
  const section = data[view]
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
          {pages.map((p) => <NavItem key={p} id={"page:" + p} text={p.replace(/\.html$/, "").replace(/-/g, " ")} />)}
        </ScrollArea>
      </nav>

      <main className="overflow-auto">
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b bg-background/95 px-6 py-3 backdrop-blur">
          <h2 className="mr-auto text-base font-semibold capitalize">{isPage ? "Case study: " + view.slice(5) : label(view)}</h2>
          {dirty ? <Badge variant="secondary">Unsaved changes</Badge> : null}
          <Button onClick={save} disabled={!dirty || saving}>{saving ? "Saving…" : "Save"}</Button>
        </div>
        <div className="space-y-4 p-6 pb-24">
          {isPage ? (
            <>
              <p className="text-muted-foreground">The page’s HTML. Edit the text between the tags; keep the tags themselves. Save, and the preview reloads.</p>
              <Textarea aria-label="Page HTML" spellCheck={false} className="min-h-[70vh] font-mono text-xs" value={html} onChange={(e) => { setHtml(e.target.value); setDirty(true) }} />
            </>
          ) : (
            <>
              {HINTS[view] ? <p className="text-muted-foreground">{HINTS[view]}</p> : null}
              {Array.isArray(section)
                ? <List arr={section} name={view} onChange={touch} path={view} />
                : Object.keys(section as Obj).map((k) => <Field key={k} obj={section as Obj} k={k} onChange={touch} path={view} />)}
            </>
          )}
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
