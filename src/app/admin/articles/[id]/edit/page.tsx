import { notFound } from "next/navigation";

import { ArticleEditorForm } from "@/components/articles/article-editor-form";
import { connectToDatabase } from "@/lib/mongodb";
import Article from "@/models/Article";

type EditArticlePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditArticlePage({ params }: EditArticlePageProps) {
  const { id } = await params;

  await connectToDatabase();
  const article = await Article.findById(id).lean();

  if (!article) {
    notFound();
  }

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold text-zinc-900">Edit article</h1>
      <ArticleEditorForm
        mode="edit"
        initialData={{
          id: article._id.toString(),
          title: article.title,
          slug: article.slug,
          metaTitle: article.metaTitle,
          metaDescription: article.metaDescription,
          excerpt: article.excerpt,
          content: article.content,
          tags: article.tags,
          featuredImage: article.featuredImage,
          additionalImages: article.additionalImages,
          status: article.status,
          seoScore: article.seoScore ?? null,
        }}
      />
    </section>
  );
}
