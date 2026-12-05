import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingScreen } from "@/components/ui/states";
import { PracticeSetup } from "./practice-setup";

export const metadata: Metadata = { title: "New practice" };

async function SetupWithParams({ searchParams }: { searchParams: PageProps<"/practice/new">["searchParams"] }) {
  const q = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return <PracticeSetup initialType={first(q.type)} initialCount={first(q.count)} />;
}

export default function Page(props: PageProps<"/practice/new">) {
  return (
    <Suspense fallback={<LoadingScreen label="Loading" />}>
      <SetupWithParams searchParams={props.searchParams} />
    </Suspense>
  );
}
