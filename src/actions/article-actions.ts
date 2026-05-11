"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";

import { requireRole } from "@/lib/auth/authorization";
import { connectToDatabase } from "@/lib/mongodb";
import { createUniqueSlug, buildExcerpt } from "@/lib/articles";
import { normalizeTags } from "@/lib/slug";
import {
  articleInputSchema,
  type ArticleInput,
} from "@/lib/validators/article";
import Article from "@/models/Article";

type ActionResult = {
  ok: boolean;
  id?: string;
  error?: string;
};

function ensureAuthenticatedUserId(sessionUserId?: string): string {
  if (!sessionUserId || !Types.ObjectId.isValid(sessionUserId)) {
    throw new Error("Unauthorized request.");
  }
  return sessionUserId;
}

export async function createArticleAction(input: ArticleInput): Promise<ActionResult> {
  let userId = "";
  try {
    const user = await requireRole(["admin", "editor"]);
    userId = ensureAuthenticatedUserId(user.id);
  } catch {
    return { ok: false, error: "Not enough permissions." };
  }

  const parsed = articleInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid article payload." };
  }

  await connectToDatabase();

  const data = parsed.data;
  const slug = await createUniqueSlug(data.slug || data.title);

  const article = await Article.create({
    ...data,
    slug,
    excerpt: data.excerpt || buildExcerpt(data.content),
    tags: normalizeTags(data.tags),
    author: new Types.ObjectId(userId),
  });

  revalidatePath("/admin/articles");
  revalidatePath("/admin");

  return {
    ok: true,
    id: article._id.toString(),
  };
}

export async function updateArticleAction(input: ArticleInput): Promise<ActionResult> {
  try {
    await requireRole(["admin", "editor"]);
  } catch {
    return { ok: false, error: "Not enough permissions." };
  }

  const parsed = articleInputSchema.safeParse(input);
  if (!parsed.success || !parsed.data.id) {
    return { ok: false, error: "Invalid update payload." };
  }

  await connectToDatabase();

  const data = parsed.data;
  const slug = await createUniqueSlug(data.slug || data.title, data.id);

  const updated = await Article.findByIdAndUpdate(
    data.id,
    {
      ...data,
      slug,
      excerpt: data.excerpt || buildExcerpt(data.content),
      tags: normalizeTags(data.tags),
    },
    { new: true },
  );

  if (!updated) {
    return { ok: false, error: "Article not found." };
  }

  revalidatePath("/admin/articles");
  revalidatePath(`/admin/articles/${data.id}/edit`);
  revalidatePath(`/posts/${slug}`);

  return {
    ok: true,
    id: updated._id.toString(),
  };
}

export async function deleteArticleAction(id: string): Promise<ActionResult> {
  try {
    await requireRole(["admin"]);
  } catch {
    return { ok: false, error: "Only admins can delete articles." };
  }

  if (!Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid article id." };
  }

  await connectToDatabase();

  await Article.findByIdAndDelete(id);

  revalidatePath("/admin/articles");
  revalidatePath("/admin");

  return { ok: true };
}
