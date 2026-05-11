import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { connectToDatabase } from "@/lib/mongodb";
import Article from "@/models/Article";

type PostsPageProps = {
  searchParams: Promise<{
    page?: string;
    search?: string;
    tag?: string;
  }>;
};

export default async function PostsPage({ searchParams }: PostsPageProps) {
  const { page: pageRaw, search = "", tag = "" } = await searchParams;
  const page = Math.max(1, Number(pageRaw ?? "1"));
  const limit = 9;

  const filter: {
    status: "published";
    $or?: Array<Record<string, unknown>>;
    tags?: string;
  } = { status: "published" };

  if (search.trim()) {
    filter.$or = [
      { title: { $regex: search.trim(), $options: "i" } },
      { excerpt: { $regex: search.trim(), $options: "i" } },
      { tags: { $regex: search.trim(), $options: "i" } },
    ];
  }

  if (tag.trim()) {
    filter.tags = tag.trim().toLowerCase();
  }

  await connectToDatabase();

  const [items, total] = await Promise.all([
    Article.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("title slug excerpt tags featuredImage createdAt")
      .lean(),
    Article.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <main className="min-h-screen bg-gradient-to-b from-cyan-50 via-white to-amber-50 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="space-y-2">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">NeuraCMS</p>
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900">Published Articles</h1>
          <p className="text-zinc-600">Headless content stream powered by Next.js and AI.</p>
        </header>

        <form className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-[1fr_1fr_auto]">
          <input
            type="text"
            name="search"
            placeholder="Search by title, excerpt or tags"
            defaultValue={search}
            className="h-10 rounded-lg border border-zinc-200 px-3 text-sm outline-none ring-0 focus:border-zinc-400"
          />
          <input
            type="text"
            name="tag"
            placeholder="Filter by tag"
            defaultValue={tag}
            className="h-10 rounded-lg border border-zinc-200 px-3 text-sm outline-none ring-0 focus:border-zinc-400"
          />
          <button className="h-10 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white">Apply</button>
        </form>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((post) => (
            <Card key={post._id.toString()} className="border-zinc-200 bg-white">
              <CardHeader>
                <CardTitle className="line-clamp-2 text-xl">
                  <Link href={`/posts/${post.slug}`} className="hover:underline">
                    {post.title}
                  </Link>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="line-clamp-3 text-sm text-zinc-600">{post.excerpt}</p>
                <div className="flex flex-wrap gap-2">
                  {post.tags.slice(0, 4).map((currentTag) => (
                    <Badge key={`${post._id.toString()}-${currentTag}`} variant="outline">
                      {currentTag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <footer className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-600">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Link
              href={`/posts?page=${Math.max(1, page - 1)}&search=${encodeURIComponent(search)}&tag=${encodeURIComponent(tag)}`}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm text-zinc-700"
            >
              Prev
            </Link>
            <Link
              href={`/posts?page=${Math.min(totalPages, page + 1)}&search=${encodeURIComponent(search)}&tag=${encodeURIComponent(tag)}`}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm text-zinc-700"
            >
              Next
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
