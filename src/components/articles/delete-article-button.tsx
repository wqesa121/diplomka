"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { deleteArticleAction } from "@/actions/article-actions";
import { Button } from "@/components/ui/button";

type DeleteArticleButtonProps = {
  articleId: string;
};

export function DeleteArticleButton({ articleId }: DeleteArticleButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => {
        const approved = window.confirm("Удалить статью? Это действие необратимо.");
        if (!approved) {
          return;
        }

        startTransition(async () => {
          await deleteArticleAction(articleId);
          router.refresh();
        });
      }}
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  );
}
