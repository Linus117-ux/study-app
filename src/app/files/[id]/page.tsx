import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatBytes, previewKind, youtubeId } from "@/lib/files";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { FileActions } from "@/components/FileActions";

export default function FilePage({ params }: PageProps<"/files/[id]">) {
  return (
    <Suspense fallback={<Skeleton lines={4} />}>
      <FileView params={params} />
    </Suspense>
  );
}

async function FileView({ params }: Pick<PageProps<"/files/[id]">, "params">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: file } = await supabase
    .from("files")
    .select("*, units(name, colour), chapters(id, title)")
    .eq("id", id)
    .maybeSingle();
  if (!file) notFound();

  const kind = previewKind(file);
  let src: string | null = file.url;
  let text: string | null = null;
  if (file.kind === "file" && file.storage_path) {
    const { data } = await supabase.storage.from("study-files").createSignedUrl(file.storage_path, 3600);
    src = data?.signedUrl ?? null;
    if (kind === "text" && src && (file.size_bytes ?? 0) < 512 * 1024) {
      text = await fetch(src).then((r) => (r.ok ? r.text() : null)).catch(() => null);
    }
  }
  const back = file.chapters ? `/chapters/${file.chapters.id}` : `/units/${file.unit_id}`;
  const ytId = kind === "youtube" && file.url ? youtubeId(file.url) : null;

  return (
    <>
      <PageHeader
        title={file.name}
        back={back}
        colour={file.units?.colour}
        subtitle={[file.units?.name, file.chapters?.title, formatBytes(file.size_bytes)].filter(Boolean).join(" · ")}
      />
      <div className="space-y-4">
        {src && kind === "image" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={file.name} className="w-full rounded-2xl border border-zinc-200 dark:border-zinc-800" />
        )}
        {src && kind === "pdf" && (
          <iframe src={src} title={file.name} className="h-[75vh] w-full rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800" />
        )}
        {src && kind === "audio" && <audio controls src={src} className="w-full" />}
        {src && kind === "video" && <video controls src={src} className="w-full rounded-2xl bg-black" playsInline />}
        {kind === "text" && (
          <pre className="card max-h-[70vh] overflow-auto text-xs whitespace-pre-wrap">{text ?? "Too large to preview — open the file instead."}</pre>
        )}
        {ytId && (
          <iframe
            className="aspect-video w-full rounded-2xl"
            src={`https://www.youtube-nocookie.com/embed/${ytId}`}
            title={file.name}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}
        {kind === "none" && (
          <p className="card text-sm text-zinc-500">No in-app preview for this file type. Open or download it below.</p>
        )}
        {kind === "link" && <p className="card text-sm break-all text-zinc-500">{file.url}</p>}

        <FileActions id={file.id} storagePath={file.storage_path} href={src} isLink={file.kind === "link"} back={back} />
      </div>
    </>
  );
}
