import { Suspense } from "react";
import { PageHeader, Skeleton } from "@/components/PageHeader";
import { ReviewSession } from "@/components/ReviewSession";

export const metadata = { title: "Review" };

// Static shell: cards come from IndexedDB on the device, so this page works offline.
export default function ReviewPage() {
  return (
    <>
      <PageHeader title="Review" subtitle="Spaced repetition across all units" />
      <Suspense fallback={<Skeleton lines={2} />}>
        <ReviewSession />
      </Suspense>
    </>
  );
}
