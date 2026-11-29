import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TOOLS, type ToolKey } from "@/lib/tools/catalog";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { ToolView } from "@/components/tools/ToolView";

export default function ToolPage({ params }: PageProps<"/tools/[tool]">) {
  return (
    <Suspense fallback={<Skeleton lines={3} />}>
      <Tool params={params} />
    </Suspense>
  );
}

async function Tool({ params }: Pick<PageProps<"/tools/[tool]">, "params">) {
  const { tool } = await params;
  if (!(tool in TOOLS) || TOOLS[tool as ToolKey].perUnit) notFound();
  const t = TOOLS[tool as ToolKey];
  return (
    <>
      <PageHeader title={t.title} back="/tools" subtitle={t.blurb} />
      <ToolView tool={tool as ToolKey} />
    </>
  );
}
