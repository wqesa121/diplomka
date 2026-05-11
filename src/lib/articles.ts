import { Types } from "mongoose";

import { connectToDatabase } from "@/lib/mongodb";
import { slugify } from "@/lib/slug";
import Article from "@/models/Article";

export async function createUniqueSlug(
  raw: string,
  excludeId?: string,
): Promise<string> {
  await connectToDatabase();

  const base = slugify(raw);
  if (!base) {
    return "article";
  }

  let candidate = base;
  let index = 1;

  // Ensure deterministic unique slugs for edits and new entries.
  while (true) {
    const query: Record<string, unknown> = { slug: candidate };

    if (excludeId && Types.ObjectId.isValid(excludeId)) {
      query._id = { $ne: new Types.ObjectId(excludeId) };
    }

    const exists = await Article.exists(query);
    if (!exists) {
      return candidate;
    }

    candidate = `${base}-${index}`;
    index += 1;
  }
}

export function buildExcerpt(content: unknown): string {
  const source =
    typeof content === "string" ? content : JSON.stringify(content, null, 0);

  return source
    .replace(/[#*_`>\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
}
