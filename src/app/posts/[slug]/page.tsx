import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { connectToDatabase } from "@/lib/mongodb";
import { renderArticleContent } from "@/lib/content-render";
import Article from "@/models/Article";

type PostPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;

  await connectToDatabase();
  const post = await Article.findOne({ slug, status: "published" })
    .select("title metaTitle metaDescription")
    .lean();

  if (!post) {
    return {
      title: "Post not found",
    };
  }

  return {
    title: post.metaTitle || post.title,
    description: post.metaDescription,
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;

  await connectToDatabase();

  const post = await Article.findOne({ slug, status: "published" })
    .select("title metaDescription tags content createdAt")
    .lean();

  if (!post) {
    notFound();
  }

  const contentHtml = renderArticleContent(post.content);

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-8 md:px-8">
      <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 md:p-10">
        <header className="space-y-3">
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900">{post.title}</h1>
          <p className="text-zinc-600">{post.metaDescription}</p>
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        </header>

        <div
          className="prose prose-zinc max-w-none prose-headings:tracking-tight"
          dangerouslySetInnerHTML={{ __html: contentHtml }}
        />
      </article>
    </main>
  );
}
