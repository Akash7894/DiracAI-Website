"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect, useRef, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Tag,
  Check,
  Copy,
  BookOpen,
  ArrowRight,
  Twitter,
  Linkedin,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import {
  subscribeBlogUpdates,
  PublicBlogPost,
  fetchBlogBySlug,
  fetchPublicBlogsClient,
} from "@/lib/blog-data";

const imagePositionClass = (pos?: PublicBlogPost["imagePosition"]) => {
  if (pos === "left") return "object-left";
  if (pos === "right") return "object-right";
  return "object-center";
};

export default function BlogPostClient() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const blogBase = pathname?.startsWith("/blogs") ? "/blogs" : "/blog";

  const slug = typeof params?.slug === "string" ? params.slug : null;

  const [post, setPost] = useState<PublicBlogPost | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<PublicBlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareStatus, setShareStatus] = useState<"idle" | "shared" | "copied">("idle");
  const [readingProgress, setReadingProgress] = useState(0);
  const imgCounter = useRef(0);

  /* Reading progress bar */
  useEffect(() => {
    const handleScroll = () => {
      const el = document.documentElement;
      const scrollTop = el.scrollTop || document.body.scrollTop;
      const scrollHeight = el.scrollHeight - el.clientHeight;
      const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
      setReadingProgress(progress);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* Load blog post */
  useEffect(() => {
    if (!slug) return;
    imgCounter.current = 0;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const current = await fetchBlogBySlug(slug);
      if (cancelled) return;
      if (!current) {
        setPost(null);
        setRelatedPosts([]);
        setLoading(false);
        return;
      }
      setPost(current);
      const blogs = (await fetchPublicBlogsClient()).filter(
        (b): b is PublicBlogPost => Boolean(b?.slug)
      );
      if (cancelled) return;
      setRelatedPosts(
        blogs
          .filter((b) => b.slug !== current.slug && b.category === current.category)
          .slice(0, 3)
      );
      setLoading(false);
    };
    void load();
    const unsub = subscribeBlogUpdates(() => void load());
    return () => { cancelled = true; unsub?.(); };
  }, [slug]);

  const onShare = async () => {
    if (!post) return;
    const url = window.location.href;
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await (navigator as any).share({ title: post.title || "", text: post.excerpt || "", url });
        setShareStatus("shared");
        window.setTimeout(() => setShareStatus("idle"), 2000);
        return;
      } catch { }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareStatus("copied");
      window.setTimeout(() => setShareStatus("idle"), 2000);
    } catch {
      alert("Please copy the URL from the address bar.");
    }
  };

  const shareOnTwitter = () => {
    if (!post) return;
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(post.title || "");
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, "_blank");
  };

  const shareOnLinkedIn = () => {
    if (!post) return;
    const url = encodeURIComponent(window.location.href);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`, "_blank");
  };

  /* Loading state */
  if (loading || !slug) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#F8FAFC]">
        <div className="relative">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-[#245091]/20 border-t-[#245091]" />
          <div className="absolute inset-0 flex items-center justify-center">
            <BookOpen className="size-6 text-[#245091]/60" />
          </div>
        </div>
        <p className="text-sm text-gray-400 animate-pulse">Loading article…</p>
      </div>
    );
  }

  /* Not found */
  if (!post) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC]">
        <div className="text-center space-y-4 px-6">
          <div className="text-6xl mb-4">📄</div>
          <h2 className="text-2xl font-semibold text-gray-900">Article not found</h2>
          <p className="text-gray-400">The blog post you're looking for doesn't exist or has been removed.</p>
          <button
            onClick={() => router.push(blogBase)}
            className="mt-4 inline-flex items-center gap-2 px-6 py-3 bg-[#245091] text-white text-sm font-semibold hover:bg-[#245091]/90 transition"
          >
            <ArrowLeft className="size-4" /> Back to Blog
          </button>
        </div>
      </div>
    );
  }

  const tags = post.tags ?? [];

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC]">

      {/* Reading Progress Bar */}
      <div
        className="fixed top-0 left-0 z-[100] h-0.5 bg-[#245091] transition-all duration-150"
        style={{ width: `${readingProgress}%` }}
      />

      {/* ── CINEMATIC HERO ── */}
      <section className="relative w-full overflow-hidden min-h-[62vh] flex items-end">
        {post.image ? (
          <div className="absolute inset-0 z-0">
            <img
              src={post.image}
              alt=""
              className={`h-full w-full object-cover ${imagePositionClass(post.imagePosition)}`}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/50 to-black/85" />
          </div>
        ) : (
          <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#0f172a] via-[#1e3a5f] to-[#245091]/80" />
        )}

        <div className="relative z-10 container max-w-6xl px-4 md:px-8 pt-28 pb-14 md:pb-20 w-full">
          {/* Back link */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
            <Link
              href={blogBase}
              className="inline-flex items-center gap-2 text-white/70 hover:text-white text-sm font-medium transition-colors mb-10 group"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
              Back to Blog
            </Link>
          </motion.div>

          {/* Hero grid: left content | right info card */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-8 lg:gap-16 items-end">

            {/* LEFT */}
            <div>
              {post.category && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }} className="mb-5">
                  <span className="inline-flex items-center gap-1.5 bg-[#245091] px-4 py-1.5 text-xs font-bold text-white uppercase tracking-widest">
                    {post.category}
                  </span>
                </motion.div>
              )}

              {post.title && (
                <motion.h1
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }}
                  className="mb-5 text-3xl sm:text-4xl md:text-5xl font-light leading-tight text-white"
                >
                  {post.title}
                </motion.h1>
              )}

              {post.excerpt && (
                <motion.p
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
                  className="mb-8 text-base text-gray-300 leading-relaxed max-w-2xl"
                >
                  {post.excerpt}
                </motion.p>
              )}

              {/* Author + meta strip */}
              <motion.div
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 }}
                className="flex flex-wrap items-center gap-5"
              >
                {(post.author?.name || post.author?.avatar) && (
                  <div className="flex items-center gap-3">
                    <Avatar className="size-10 border-2 border-white/30">
                      {post.author?.avatar && <AvatarImage src={post.author.avatar} />}
                      <AvatarFallback className="bg-[#245091] text-white text-sm font-bold">
                        {post.author?.name?.[0] ?? "D"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      {post.author?.name && <p className="text-sm font-semibold text-white">{post.author.name}</p>}
                      {post.author?.role && <p className="text-xs text-gray-400">{post.author.role}</p>}
                    </div>
                  </div>
                )}
                {post.date && (
                  <span className="flex items-center gap-1.5 text-sm text-gray-400">
                    <Calendar className="size-4" /> {post.date}
                  </span>
                )}
                {typeof post.readingTime === "number" && (
                  <span className="flex items-center gap-1.5 text-sm text-gray-400">
                    <Clock className="size-4" /> {post.readingTime} min read
                  </span>
                )}
              </motion.div>
            </div>

            {/* RIGHT — Article Info card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}
              className="hidden lg:block"
            >
              <div className="border border-white/20 bg-white/10 backdrop-blur-md p-5 space-y-4 text-white">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Article Info</h3>
                {post.category && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Category</span>
                    <span className="font-semibold text-xs bg-[#245091] text-white px-2.5 py-0.5">{post.category}</span>
                  </div>
                )}
                {post.date && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Published</span>
                    <span className="font-medium text-white">{post.date}</span>
                  </div>
                )}
                {typeof post.readingTime === "number" && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Reading time</span>
                    <span className="font-medium text-white">{post.readingTime} min</span>
                  </div>
                )}
                {tags.length > 0 && (
                  <div className="pt-3 border-t border-white/20">
                    <p className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wider">Tags</p>
                    <div className="flex flex-wrap gap-1.5">
                      {tags.slice(0, 6).map((t, i) => (
                        <span key={i} className="bg-white/15 text-white/80 px-2.5 py-0.5 text-[11px]">{t}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── MAIN CONTENT ── */}
      <section className="container max-w-6xl px-4 md:px-8 py-14">

        {/* Article body */}
        <motion.article
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
        >
          {/* Content area — frameless, clean white */}
          <div className="bg-white px-6 sm:px-10 md:px-16 py-10 md:py-14 mb-10 shadow-sm">
            <div className="max-w-none text-gray-800">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  p: ({ node, ...props }) => (
                    <p className="mb-5 leading-[1.85] text-gray-600 text-base text-justify" {...props} />
                  ),
                  h2: ({ node, ...props }) => (
                    <h2 className="mt-10 mb-4 text-2xl font-semibold tracking-tight text-gray-900 border-b border-gray-100 pb-2 clear-both" {...props} />
                  ),
                  h3: ({ node, ...props }) => (
                    <h3 className="mt-7 mb-3 text-xl font-semibold text-gray-900 clear-both" {...props} />
                  ),
                  h4: ({ node, ...props }) => (
                    <h4 className="mt-5 mb-2 text-lg font-semibold text-gray-900 clear-both" {...props} />
                  ),
                  ul: ({ node, ...props }) => (
                    <ul className="mb-5 list-disc space-y-2 pl-5 sm:pl-6 text-gray-600" {...props} />
                  ),
                  ol: ({ node, ...props }) => (
                    <ol className="mb-5 list-decimal space-y-2 pl-5 sm:pl-6 text-gray-600" {...props} />
                  ),
                  li: ({ node, ...props }) => (
                    <li className="leading-relaxed text-justify" {...props} />
                  ),
                  blockquote: ({ node, ...props }) => (
                    <blockquote className="my-6 border-l-4 border-[#245091] bg-[#245091]/5 pl-5 pr-3 py-3 italic text-gray-500 clear-both" {...props} />
                  ),
                  hr: () => <hr className="my-8 border-gray-100 clear-both" />,
                  code: ({ node, inline, ...props }: { node?: any; inline?: boolean; [key: string]: any }) =>
                    inline ? (
                      <code className="rounded bg-gray-100 px-1.5 py-0.5 text-sm font-mono text-[#245091]" {...props} />
                    ) : (
                      <code className="block overflow-x-auto rounded bg-gray-50 border border-gray-100 p-5 text-sm font-mono leading-relaxed" {...props} />
                    ),
                  img: ({ src, alt }: { src?: string; alt?: string }) => {
                    if (!src) return null;
                    imgCounter.current += 1;
                    const isRight = imgCounter.current % 2 === 1;
                    const hasCaption = alt && alt.trim() && alt !== src;
                    return (
                      <figure
                        className={`my-4 ${isRight
                          ? "float-right ml-6 mb-4 w-full sm:w-[45%]"
                          : "float-left mr-6 mb-4 w-full sm:w-[45%]"
                          }`}
                        style={{ clear: "none" }}
                      >
                        <div className="overflow-hidden border border-gray-100 shadow-sm">
                          <img
                            src={src}
                            alt={alt || ""}
                            className="w-full h-auto"
                            style={{ display: "block" }}
                            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                          />
                        </div>
                        {hasCaption && (
                          <figcaption className="mt-2 text-center text-xs text-gray-400 italic">{alt}</figcaption>
                        )}
                      </figure>
                    );
                  },
                }}
              >
                {((post as any).content || "")
                  .replace(/\r\n/g, "\n")
                  .replace(/\r/g, "\n")
                  .replace(/!\[([^\]]*)\]\s*\(([^)]*)\)/g, (match: string, alt: string, url: string) => {
                    const cleanUrl = url.trim().replace(/\s+/g, "%20");
                    return `![${alt.trim()}](${cleanUrl})`;
                  })
                }
              </ReactMarkdown>
              <div className="clear-both" />
            </div>
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }} className="mb-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 text-sm text-gray-500 font-medium mr-1">
                  <Tag className="size-4" /> Tags:
                </span>
                {tags.map((t, i) => (
                  <span key={i} className="bg-[#245091]/8 text-[#245091] border border-[#245091]/20 px-3 py-1 text-xs font-medium hover:bg-[#245091]/15 transition-colors cursor-default">
                    {t}
                  </span>
                ))}
              </div>
            </motion.div>
          )}

          {/* Share Bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.35 }}
            className="bg-white border border-gray-100 p-5 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between mb-8 shadow-sm"
          >
            <div>
              <p className="font-semibold text-sm text-gray-900">Found this helpful?</p>
              <p className="text-xs text-gray-400 mt-0.5">Share it with your network</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={shareOnTwitter} className="inline-flex items-center gap-1.5 bg-sky-50 text-sky-600 hover:bg-sky-500 hover:text-white px-4 py-2 text-xs font-semibold transition-all duration-200 border border-sky-100">
                <Twitter className="size-3.5" /> Twitter
              </button>
              <button onClick={shareOnLinkedIn} className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white px-4 py-2 text-xs font-semibold transition-all duration-200 border border-blue-100">
                <Linkedin className="size-3.5" /> LinkedIn
              </button>
              <button onClick={onShare} className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-700 hover:bg-[#245091] hover:text-white px-4 py-2 text-xs font-semibold transition-all duration-200">
                {shareStatus === "copied" ? <><Check className="size-3.5" /> Copied!</> : shareStatus === "shared" ? <><Check className="size-3.5" /> Shared!</> : <><Copy className="size-3.5" /> Copy Link</>}
              </button>
            </div>
          </motion.div>

          {/* Author Card */}
          {(post.author?.name || post.author?.avatar) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}
              className="bg-white border border-gray-100 p-6 flex items-center gap-5 mb-12 shadow-sm"
            >
              <Avatar className="size-16 border-2 border-[#245091]/20 shrink-0">
                {post.author?.avatar && <AvatarImage src={post.author.avatar} />}
                <AvatarFallback className="bg-[#245091] text-white text-xl font-bold">
                  {post.author?.name?.[0] ?? "D"}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-1">Written by</p>
                <p className="font-semibold text-lg text-gray-900 leading-tight">{post.author.name ?? "DiracAI Team"}</p>
                {post.author?.role && (
                  <span className="inline-block mt-1.5 bg-[#245091]/10 text-[#245091] text-xs font-medium px-2.5 py-0.5">
                    {post.author.role}
                  </span>
                )}
              </div>
            </motion.div>
          )}
        </motion.article>

        {/* ── Related Posts ── */}
        {relatedPosts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
            className="border-t border-gray-200 pt-12"
          >
            <div className="flex items-end gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold tracking-widest text-[#245091] uppercase mb-1">Continue Reading</p>
                <h3 className="text-2xl font-light text-gray-900">
                  Related <span className="font-semibold">Articles</span>
                </h3>
              </div>
              <div className="flex-1 h-px bg-gray-200 mb-1.5" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedPosts.map((r) => (
                <Link key={r.slug} href={`${blogBase}/${r.slug}`}>
                  <div className="group bg-transparent hover:bg-white hover:shadow-lg transition-all duration-300 overflow-hidden">
                    <div className="aspect-video overflow-hidden bg-gray-100">
                      {r.image ? (
                        <img src={r.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" alt={r.title ?? ""} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#245091]/10 to-gray-100">
                          <BookOpen className="size-8 text-[#245091]/20" />
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      {r.category && (
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#245091] mb-2">{r.category}</p>
                      )}
                      <p className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-[#245091] transition-colors leading-snug mb-2">{r.title}</p>
                      <p className="text-xs text-gray-400 flex items-center gap-1">
                        <Calendar className="size-3" /> {r.date}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-8">
              <Link href={blogBase} className="inline-flex items-center gap-2 text-sm font-semibold text-[#245091] hover:gap-3 transition-all">
                View all articles <ArrowRight className="size-4" />
              </Link>
            </div>
          </motion.div>
        )}

        {relatedPosts.length === 0 && (
          <div className="border-t border-gray-200 pt-12 text-center">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Explore More Articles</h3>
            <p className="text-gray-400 mb-8 text-sm">Discover more insights on AI, technology, and business strategy.</p>
            <Link href={blogBase}>
              <button className="inline-flex items-center gap-2 px-8 py-3 bg-[#245091] text-white text-sm font-semibold hover:bg-[#245091]/90 transition group">
                Browse All Articles <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
