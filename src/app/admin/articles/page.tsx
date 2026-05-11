import Link from "next/link";

import { auth } from "@/auth";
import { DeleteArticleButton } from "@/components/articles/delete-article-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { connectToDatabase } from "@/lib/mongodb";
import Article from "@/models/Article";

export default async function ArticlesPage() {
  const session = await auth();
  await connectToDatabase();

  const articles = await Article.find({})
    .sort({ updatedAt: -1 })
    .select("title slug status tags updatedAt")
    .lean();

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold text-zinc-900">Articles</h1>
        <Link
          href="/admin/articles/new"
          className={cn(buttonVariants({ variant: "default" }))}
        >
          Create article
        </Link>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Content list</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {articles.length === 0 ? (
            <p className="text-sm text-zinc-600">No articles yet.</p>
          ) : (
            articles.map((article) => (
              <article
                key={article._id.toString()}
                className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-2">
                  <p className="text-lg font-medium text-zinc-900">{article.title}</p>
                  <p className="text-sm text-zinc-600">/{article.slug}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={article.status === "published" ? "default" : "secondary"}>
                      {article.status}
                    </Badge>
                    {article.tags.slice(0, 3).map((tag) => (
                      <Badge key={`${article._id.toString()}-${tag}`} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/articles/${article._id.toString()}/edit`}
                    className={cn(buttonVariants({ variant: "outline" }))}
                  >
                    Edit
                  </Link>
                  {session?.user?.role === "admin" ? (
                    <DeleteArticleButton articleId={article._id.toString()} />
                  ) : null}
                </div>
              </article>
            ))
          )}
        </CardContent>
      </Card>
    </section>
  );
}
