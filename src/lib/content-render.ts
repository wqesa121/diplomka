import type { JSONContent } from "@tiptap/core";
import { generateHTML } from "@tiptap/html";
import sanitizeHtml from "sanitize-html";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Heading from "@tiptap/extension-heading";
import TextAlign from "@tiptap/extension-text-align";

const extensions = [
  StarterKit,
  Underline,
  Highlight,
  Link,
  Heading.configure({ levels: [1, 2, 3] }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
];

export function renderArticleContent(content: unknown): string {
  let rawHtml = "";

  if (!content) {
    return "";
  }

  if (typeof content === "string") {
    rawHtml = content;
  } else {
    rawHtml = generateHTML(content as JSONContent, extensions);
  }

  return sanitizeHtml(rawHtml, {
    allowedTags: [
      "h1",
      "h2",
      "h3",
      "p",
      "ul",
      "ol",
      "li",
      "strong",
      "em",
      "u",
      "blockquote",
      "code",
      "pre",
      "a",
      "hr",
      "br",
      "span",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      span: ["style"],
      '*': ["style"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "nofollow noopener noreferrer",
        target: "_blank",
      }),
    },
  });
}
