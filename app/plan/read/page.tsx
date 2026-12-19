import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanReader } from "@/components/plan/PlanReader";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Today's reading",
  description: "Read today's chapter and hear it read aloud free in Walk. Sleep, the soft night reading, comes with Premium.",
  path: "/plan/read",
  noindex: true,
});

export default function PlanReadPage() {
  return (
    <Suspense>
      <PlanReader />
    </Suspense>
  );
}
