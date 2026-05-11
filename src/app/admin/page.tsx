import { connectToDatabase } from "@/lib/mongodb";
import Article from "@/models/Article";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminDashboardPage() {
  await connectToDatabase();

  const [allCount, draftCount, publishedCount] = await Promise.all([
    Article.countDocuments(),
    Article.countDocuments({ status: "draft" }),
    Article.countDocuments({ status: "published" }),
  ]);

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-900">Dashboard</h1>
        <p className="mt-1 text-zinc-600">Modern headless publishing workspace.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-zinc-500">All articles</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{allCount}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-zinc-500">Drafts</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{draftCount}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-zinc-500">Published</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{publishedCount}</CardContent>
        </Card>
      </div>
    </section>
  );
}
