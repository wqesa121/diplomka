import { ArticleEditorForm } from "@/components/articles/article-editor-form";

export default function NewArticlePage() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold text-zinc-900">New article</h1>
      <ArticleEditorForm mode="create" />
    </section>
  );
}
