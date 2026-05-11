import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/mongodb";
import Article from "@/models/Article";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? "10")));
  const search = searchParams.get("search")?.trim() ?? "";
  const tag = searchParams.get("tag")?.trim().toLowerCase() ?? "";

  const filter: {
    status: "published";
    $or?: Array<Record<string, unknown>>;
    tags?: string;
  } = {
    status: "published",
  };

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { metaDescription: { $regex: search, $options: "i" } },
      { tags: { $regex: search, $options: "i" } },
    ];
  }

  if (tag) {
    filter.tags = tag;
  }

  await connectToDatabase();

  const [items, total] = await Promise.all([
    Article.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("title slug metaTitle metaDescription excerpt tags featuredImage createdAt updatedAt")
      .lean(),
    Article.countDocuments(filter),
  ]);

  return NextResponse.json({
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    items,
  });
}
