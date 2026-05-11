import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/mongodb";
import Article from "@/models/Article";

type PostRouteProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function GET(_request: Request, context: PostRouteProps) {
  const { slug } = await context.params;

  await connectToDatabase();

  const article = await Article.findOne({
    slug,
    status: "published",
  })
    .select(
      "title slug metaTitle metaDescription excerpt content tags featuredImage additionalImages author createdAt updatedAt",
    )
    .lean();

  if (!article) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(article);
}
