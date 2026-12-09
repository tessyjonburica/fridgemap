import type { Metadata } from "next";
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
  if (!post) return { title: "Post not found" };
  const where = post.area_label ? ` in ${post.area_label}` : "";
  const description = `Free food${where}: ${post.portions_left} of ${post.portions_total} portions left. Reserve a portion on FridgeMap.`;
  return {
    title: post.title,
    description,
    openGraph: { title: post.title, description, type: "website", url: `/p/${post.id}` },
    twitter: { card: "summary_large_image", title: post.title, description },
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
