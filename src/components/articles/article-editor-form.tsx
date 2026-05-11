"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { marked } from "marked";
import type { JSONContent } from "@tiptap/core";
import { Sparkles } from "lucide-react";

import { createArticleAction, updateArticleAction } from "@/actions/article-actions";
import { generateArticleAction } from "@/actions/ai-actions";
import { TiptapEditor } from "@/components/editor/tiptap-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ArticleInput } from "@/lib/validators/article";
import type { AiGenerationInput } from "@/lib/validators/ai";

type ArticleEditorFormProps = {
  mode: "create" | "edit";
  initialData?: Partial<ArticleInput> & { id?: string };
};

const EMPTY_DOC: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

function splitTags(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ArticleEditorForm({ mode, initialData }: ArticleEditorFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [aiPending, startAiTransition] = useTransition();
  const [error, setError] = useState("");
  const [content, setContent] = useState<JSONContent>(
    (initialData?.content as JSONContent) || EMPTY_DOC,
  );
  const [incomingHtml, setIncomingHtml] = useState<string | undefined>(undefined);

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [metaTitle, setMetaTitle] = useState(initialData?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(
    initialData?.metaDescription ?? "",
  );
  const [excerpt, setExcerpt] = useState(initialData?.excerpt ?? "");
  const [tagsText, setTagsText] = useState((initialData?.tags ?? []).join(", "));
  const [featuredImage, setFeaturedImage] = useState(initialData?.featuredImage ?? "");
  const [additionalImagesText, setAdditionalImagesText] = useState(
    (initialData?.additionalImages ?? []).join("\n"),
  );
  const [status, setStatus] = useState<ArticleInput["status"]>(
    initialData?.status ?? "draft",
  );

  const [aiTopic, setAiTopic] = useState("");
  const [aiKeywords, setAiKeywords] = useState("");
  const [aiLength, setAiLength] = useState<AiGenerationInput["desiredLength"]>("medium");
  const [aiTone, setAiTone] = useState<AiGenerationInput["tone"]>("professional");
  const [aiAudience, setAiAudience] = useState("");

  const tagsPreview = useMemo(() => splitTags(tagsText), [tagsText]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>{mode === "create" ? "Create Article" : "Edit Article"}</CardTitle>
          <Dialog>
            <DialogTrigger
              render={
                <Button type="button" variant="outline">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate with AI
                </Button>
              }
            />
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>AI Article Generator</DialogTitle>
              </DialogHeader>
              <form
                className="grid gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  setError("");

                  startAiTransition(async () => {
                    const result = await generateArticleAction({
                      topic: aiTopic,
                      keywords: aiKeywords,
                      desiredLength: aiLength,
                      tone: aiTone,
                      audience: aiAudience,
                    });

                    if (!result.ok) {
                      setError(result.error ?? "AI generation failed.");
                      return;
                    }

                    const generated = result.data;
                    setTitle(generated.title);
                    setMetaTitle(generated.title);
                    setMetaDescription(generated.metaDescription);
                    setSlug(generated.slug);
                    setTagsText(generated.tags.join(", "));
                    setFeaturedImage(generated.featuredImage ?? "");
                    setAdditionalImagesText(generated.additionalImages.join("\n"));

                    const markdownHtml = await marked.parse(generated.articleMarkdown);
                    setIncomingHtml(String(markdownHtml));
                  });
                }}
              >
                <div className="space-y-2">
                  <Label htmlFor="ai-topic">Topic / Main title</Label>
                  <Input
                    id="ai-topic"
                    value={aiTopic}
                    onChange={(event) => setAiTopic(event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai-keywords">Keywords (optional)</Label>
                  <Input
                    id="ai-keywords"
                    value={aiKeywords}
                    onChange={(event) => setAiKeywords(event.target.value)}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Desired length</Label>
                    <Select
                      value={aiLength}
                      onValueChange={(value) =>
                        setAiLength(value as AiGenerationInput["desiredLength"])
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="short">Short</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="long">Long</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Tone of voice</Label>
                    <Select
                      value={aiTone}
                      onValueChange={(value) => setAiTone(value as AiGenerationInput["tone"])}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="professional">Professional</SelectItem>
                        <SelectItem value="friendly">Friendly</SelectItem>
                        <SelectItem value="authoritative">Authoritative</SelectItem>
                        <SelectItem value="conversational">Conversational</SelectItem>
                        <SelectItem value="technical">Technical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai-audience">Target audience (optional)</Label>
                  <Input
                    id="ai-audience"
                    value={aiAudience}
                    onChange={(event) => setAiAudience(event.target.value)}
                  />
                </div>
                <Button disabled={aiPending} type="submit">
                  {aiPending ? "Generating..." : "Generate Content"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setError("");

              const payload: ArticleInput = {
                id: initialData?.id,
                title,
                slug,
                metaTitle,
                metaDescription,
                excerpt,
                content,
                tags: splitTags(tagsText),
                featuredImage,
                additionalImages: additionalImagesText
                  .split("\n")
                  .map((item) => item.trim())
                  .filter(Boolean),
                status,
                seoScore: initialData?.seoScore ?? null,
              };

              startTransition(async () => {
                const result =
                  mode === "create"
                    ? await createArticleAction(payload)
                    : await updateArticleAction(payload);

                if (!result.ok) {
                  setError(result.error ?? "Failed to save article.");
                  return;
                }

                router.push("/admin/articles");
                router.refresh();
              });
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug</Label>
                <Input id="slug" value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="auto-from-title" />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={(value) => setStatus(value as ArticleInput["status"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="meta-title">Meta title</Label>
                <Input id="meta-title" value={metaTitle} onChange={(event) => setMetaTitle(event.target.value)} required />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="meta-description">Meta description (150-160)</Label>
                <Textarea
                  id="meta-description"
                  value={metaDescription}
                  onChange={(event) => setMetaDescription(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea id="excerpt" value={excerpt} onChange={(event) => setExcerpt(event.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Content (Tiptap)</Label>
              <TiptapEditor
                value={content}
                htmlContent={incomingHtml}
                onChange={(next) => {
                  setIncomingHtml(undefined);
                  setContent(next);
                }}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tags">Tags (comma-separated)</Label>
                <Input id="tags" value={tagsText} onChange={(event) => setTagsText(event.target.value)} />
                <div className="flex flex-wrap gap-2">
                  {tagsPreview.slice(0, 15).map((tag) => (
                    <Badge key={tag} variant="secondary">{tag}</Badge>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="featured-image">Featured image URL</Label>
                <Input
                  id="featured-image"
                  value={featuredImage}
                  onChange={(event) => setFeaturedImage(event.target.value)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="additional-images">Additional images (one URL per line)</Label>
                <Textarea
                  id="additional-images"
                  value={additionalImagesText}
                  onChange={(event) => setAdditionalImagesText(event.target.value)}
                />
              </div>
            </div>

            {error ? <p className="text-sm text-red-600">{error}</p> : null}

            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : mode === "create" ? "Create Article" : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
