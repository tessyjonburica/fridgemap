import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailShell, DetailSkeleton } from "@/components/layout/detail-shell";
import { getSessionUser } from "@/lib/auth";
import { getPost } from "@/lib/queries/detail";
import { siteUrl } from "@/lib/share";
import { PostView } from "./post-view";

export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) return { title: "Post not found", robots: { index: false } };
  const where = post.area_label ? ` in ${post.area_label}` : "";
  const open = post.status === "active" && post.portions_left > 0;
  const description = open
    ? `Free food${where}: ${post.portions_left} of ${post.portions_total} portions left. Reserve a portion on FridgeMap and collect it nearby.`
    : `This free food${where} has all been collected. Find more free food near you on FridgeMap.`;
  return {
    ...pageMetadata({ title: `${post.title}${where}`, description, path: `/p/${post.id}` }),
    // Posts last a few hours: let people share them, but keep finished and demo posts out of search.
    robots: open && !post.is_demo ? undefined : { index: false, follow: true },
  };
}

export default function PostPage({ params }: PageProps<"/p/[id]">) {
  return (
    <DetailShell>
      <Suspense fallback={<DetailSkeleton />}>
        <PostContent params={params} />
      </Suspense>
    </DetailShell>
  );
}

async function PostContent({ params }: { params: PageProps<"/p/[id]">["params"] }) {
  const { id } = await params;
  const [post, viewer] = await Promise.all([getPost(id), getSessionUser()]);
  if (!post) notFound();
  return <PostView initial={post} viewer={viewer} url={`${siteUrl()}/p/${post.id}`} />;
}
