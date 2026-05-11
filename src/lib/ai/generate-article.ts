import { GoogleGenerativeAI } from "@google/generative-ai";

import { env } from "@/lib/env";
import {
  aiGenerationInputSchema,
  aiGenerationOutputSchema,
  type AiGenerationInput,
} from "@/lib/validators/ai";
import { slugify } from "@/lib/slug";

type UnsplashImage = {
  id: string;
  url: string;
  thumb: string;
  alt: string;
  attribution: string;
};

function cleanJsonResponse(text: string): string {
  const stripped = text.replace(/```json|```/g, "").trim();
  const first = stripped.indexOf("{");
  const last = stripped.lastIndexOf("}");

  if (first < 0 || last < 0) {
    return stripped;
  }

  return stripped.slice(first, last + 1);
}

function trimMetaDescription(value: string): string {
  if (value.length <= 160 && value.length >= 150) {
    return value;
  }

  const sliced = value.slice(0, 160);
  if (sliced.length >= 150) {
    return sliced;
  }

  return sliced.padEnd(150, ".");
}

async function fetchUnsplashImages(query: string): Promise<UnsplashImage[]> {
  const endpoint = new URL("https://api.unsplash.com/search/photos");
  endpoint.searchParams.set("query", query);
  endpoint.searchParams.set("per_page", "6");
  endpoint.searchParams.set("orientation", "landscape");

  const response = await fetch(endpoint.toString(), {
    headers: {
      Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}`,
      "Accept-Version": "v1",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unsplash image fetch failed.");
  }

  const data = (await response.json()) as {
    results: Array<{
      id: string;
      alt_description: string | null;
      urls: { regular: string; small: string };
      user: { name: string; links: { html: string } };
    }>;
  };

  return data.results.map((item) => ({
    id: item.id,
    url: item.urls.regular,
    thumb: item.urls.small,
    alt: item.alt_description ?? "Unsplash editorial image",
    attribution: `${item.user.name} (${item.user.links.html})`,
  }));
}

export async function generateArticleWithAi(input: AiGenerationInput) {
  const parsedInput = aiGenerationInputSchema.parse(input);

  const client = new GoogleGenerativeAI(env.GOOGLE_GENERATIVE_AI_API_KEY);
  const model = client.getGenerativeModel({ model: env.GEMINI_MODEL });

  const prompt = `You are an elite SEO editor. Return ONLY strict JSON.

Generate a complete SEO package for a blog article.
Inputs:
- Topic: ${parsedInput.topic}
- Optional keywords: ${parsedInput.keywords || "none"}
- Desired length: ${parsedInput.desiredLength}
- Tone: ${parsedInput.tone}
- Target audience: ${parsedInput.audience || "general"}

Rules:
1. title: SEO-optimized, compelling, <= 160 chars
2. metaDescription: exactly 150-160 chars
3. slug: lowercase kebab-case URL slug
4. articleMarkdown: clean markdown with H1/H2/H3, bullet lists, and emphasis.
5. tags: 10-15 unique SEO keywords
6. imageQuery: short query for editorial stock photos

JSON schema:
{
  "title": "string",
  "metaDescription": "string",
  "slug": "string",
  "articleMarkdown": "string",
  "tags": ["string"],
  "imageQuery": "string"
}`;

  const generation = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      responseMimeType: "application/json",
    },
  });

  const text = generation.response.text();
  const jsonPayload = cleanJsonResponse(text);
  const parsedOutput = aiGenerationOutputSchema.parse(JSON.parse(jsonPayload));

  const output = {
    ...parsedOutput,
    slug: slugify(parsedOutput.slug || parsedOutput.title),
    metaDescription: trimMetaDescription(parsedOutput.metaDescription),
  };

  const images = await fetchUnsplashImages(output.imageQuery);

  return {
    ...output,
    featuredImage: images[0]?.url ?? "",
    additionalImages: images.slice(1).map((image) => image.url),
    imageResults: images,
  };
}
