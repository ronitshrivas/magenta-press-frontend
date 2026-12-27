"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Eye, EyeOff, Heart, MessageCircle, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { BookLoader } from "@/components/BookLoader";
import { api, ApiError } from "@/lib/api";
import type { CommentDto, LikeStatusDto, PagedResult } from "@/types";

export function ProductEngagement({ bookId, title }: { bookId: string; title: string }) {
  const { user, capabilities, notify } = useStore();
  const pathname = usePathname();
  const canModerate = capabilities.includes("content") || capabilities.includes("products");

  const [likes, setLikes] = useState<LikeStatusDto>({ bookId, likeCount: 0, likedByMe: false });
  const [likeBusy, setLikeBusy] = useState(false);

  const [comments, setComments] = useState<CommentDto[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);

  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<number>>(new Set());

  const loadComments = useCallback(async (nextPage: number, append: boolean) => {
    setLoading(true);
    try {
      const result = await api.get<PagedResult<CommentDto>>(
        `products/${encodeURIComponent(bookId)}/comments?page=${nextPage}&pageSize=20`
      );
      setComments(current => append ? [...current, ...result.items] : result.items);
      setPage(result.page);
      setHasNext(result.hasNext);
      setTotalItems(result.totalItems);
    } catch {
      // Quietly keep the section usable even if comments fail to load.
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useEffect(() => {
    let active = true;
    api.get<LikeStatusDto>(`products/${encodeURIComponent(bookId)}/likes`)
      .then(value => { if (active) setLikes(value); })
      .catch(() => undefined);
    void loadComments(1, false);
    return () => { active = false; };
  }, [bookId, user?.uid, loadComments]);

  const toggleLike = async () => {
    if (!user) {
      notify("Sign in to like this book.", "info");
      return;
    }
    setLikeBusy(true);
    try {
      const updated = await api.post<LikeStatusDto>(`products/${encodeURIComponent(bookId)}/likes/toggle`);
      setLikes(updated);
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Could not update like.", "error");
    } finally {
      setLikeBusy(false);
    }
  };

  const submitComment = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) {
      notify("Sign in to share a comment.", "info");
      return;
    }
    const body = draft.trim();
    if (!body) return;
    if (body.length > 4000) {
      notify("Comments must be 4,000 characters or fewer.", "error");
      return;
    }
    setPosting(true);
    try {
      const created = await api.post<CommentDto>(`products/${encodeURIComponent(bookId)}/comments`, { body });
      setComments(current => [created, ...current]);
      setTotalItems(count => count + 1);
      setDraft("");
      notify("Comment posted.");
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Could not post comment.", "error");
    } finally {
      setPosting(false);
    }
  };

  const deleteComment = async (commentId: number) => {
    if (!window.confirm("Delete your comment?")) return;
    try {
      await api.delete(`products/${encodeURIComponent(bookId)}/comments/${commentId}`);
      setComments(current => current.filter(item => item.id !== commentId));
      setTotalItems(count => Math.max(0, count - 1));
      notify("Comment deleted.", "info");
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Could not delete comment.", "error");
    }
  };

  const moderateComment = async (commentId: number, action: "hide" | "unhide") => {
    try {
      await api.post(`admin/comments/${commentId}/${action}`);
      setHiddenIds(current => {
        const next = new Set(current);
        if (action === "hide") next.add(commentId);
        else next.delete(commentId);
        return next;
      });
      notify(action === "hide" ? "Comment hidden from readers." : "Comment restored.", "info");
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Moderation action failed.", "error");
    }
  };

  return (
    <section className="shell border-t border-line py-12 md:py-16" aria-labelledby="reader-notes-heading">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
          <div>
            <p className="eyebrow text-action">Reader community</p>
            <h2 id="reader-notes-heading" className="type-section mt-2">Likes & comments</h2>
          </div>

          <button
            type="button"
            onClick={() => void toggleLike()}
            disabled={likeBusy}
            aria-pressed={likes.likedByMe}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-[15px] font-medium transition-colors ${
              likes.likedByMe
                ? "border-[#701B3F] bg-[#701B3F] text-paper"
                : "border-line bg-paper text-ink hover:border-action hover:text-action"
            }`}
          >
            <Heart size={16} fill={likes.likedByMe ? "currentColor" : "none"} aria-hidden="true" />
            <span>{likes.likeCount}</span>
            <span className="sr-only">likes for {title}</span>
          </button>
        </div>

        {/* Comment composer */}
        <div className="mt-7">
          {user ? (
            <form onSubmit={event => void submitComment(event)} className="space-y-3">
              <label className="block">
                <span className="label">Share your thoughts</span>
                <textarea
                  className="input min-h-24"
                  maxLength={4000}
                  value={draft}
                  onChange={event => setDraft(event.target.value)}
                  placeholder="Write a reflection or note for other readers…"
                  required
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs muted">{draft.length}/4000</span>
                <button type="submit" className="button button-primary" disabled={posting || !draft.trim()}>
                  {posting ? <BookLoader size="sm" label="Posting comment" /> : <MessageCircle size={15} />}
                  {posting ? "Posting…" : "Post comment"}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 border border-line bg-surface p-5">
              <p className="type-body muted">Sign in to like this edition or join the reader discussion.</p>
              <Link href={`/login?next=${encodeURIComponent(pathname || "/")}`} className="button button-secondary shrink-0">
                Sign in
              </Link>
            </div>
          )}
        </div>

        {/* Comments list */}
        <div className="mt-9">
          <p className="eyebrow muted mb-4">
            {totalItems} {totalItems === 1 ? "comment" : "comments"}
          </p>

          {loading && !comments.length ? (
            <div className="flex items-center justify-center gap-3 py-10 text-sm muted">
              <BookLoader size="sm" label="Loading comments" />
              Loading comments…
            </div>
          ) : comments.length ? (
            <ul className="divide-y divide-line border-y border-line">
              {comments.map(comment => {
                const isHidden = hiddenIds.has(comment.id);
                return (
                  <li key={comment.id} className={`py-5 ${isHidden ? "opacity-60" : ""}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                        <span className="font-medium text-ink">{comment.authorName || "Reader"}</span>
                        <span className="text-xs muted">
                          {new Date(comment.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        {isHidden && <span className="badge text-xs">Hidden</span>}
                      </div>

                      <div className="flex items-center gap-1">
                        {canModerate && (
                          <button
                            type="button"
                            onClick={() => void moderateComment(comment.id, isHidden ? "unhide" : "hide")}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded px-2.5 text-xs muted transition-colors hover:bg-surface hover:text-ink"
                            aria-label={isHidden ? "Restore comment" : "Hide comment"}
                          >
                            {isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                            <span>{isHidden ? "Unhide" : "Hide"}</span>
                          </button>
                        )}
                        {comment.mine && (
                          <button
                            type="button"
                            onClick={() => void deleteComment(comment.id)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded px-2.5 text-xs muted transition-colors hover:bg-surface hover:text-[var(--error)]"
                            aria-label="Delete comment"
                          >
                            <Trash2 size={14} />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="type-body mt-2.5 whitespace-pre-wrap break-words text-ink/90">{comment.body}</p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="border-y border-line py-8 text-center text-sm muted">
              No reader comments yet. Be the first to share a note.
            </p>
          )}

          {hasNext && (
            <div className="mt-6 text-center">
              <button
                type="button"
                className="button button-secondary"
                disabled={loading}
                onClick={() => void loadComments(page + 1, true)}
              >
                {loading ? "Loading…" : "Load more comments"}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
