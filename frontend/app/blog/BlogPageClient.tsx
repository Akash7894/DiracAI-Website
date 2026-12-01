"use client"

import { useEffect, useMemo, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarDays,
  Clock,
  Search,
  Filter,
  Tag,
  ArrowRight,
  BookOpen,
  MapPin,
  Phone,
  Mail,
} from "lucide-react"

import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"

import {
  subscribeBlogUpdates,
  PublicBlogPost,
  fetchPublicBlogsClient,
} from "@/lib/blog-data"

const imagePositionClass = (pos?: PublicBlogPost["imagePosition"]) => {
  if (pos === "left") return "object-left"
  if (pos === "right") return "object-right"
  return "object-center"
}

function isValidPost(p: any): p is PublicBlogPost {
  return (
    p &&
    typeof p === "object" &&
    typeof p.slug === "string" &&
    p.slug.length > 0 &&
    (p.status === "published" || p.status == null)
  )
}

export default function BlogPageClient({
  initialPosts,
  blogBase: blogBaseProp,
}: {
  initialPosts: PublicBlogPost[]
  blogBase?: string
}) {
  const pathname = usePathname()
  const blogBase = blogBaseProp || (pathname?.startsWith("/blogs") ? "/blogs" : "/blog")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [allPosts, setAllPosts] = useState<PublicBlogPost[]>(() =>
    (initialPosts || []).filter(isValidPost)
  )
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const blogs = await fetchPublicBlogsClient()
      if (cancelled) return
      setAllPosts(blogs.filter(isValidPost))
      setLoading(false)
    }

    const unsub = subscribeBlogUpdates(() => void load())
    return () => {
      cancelled = true
      unsub?.()
    }
  }, [])

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(
          allPosts
            .map((p) => p.category)
            .filter((c): c is string => typeof c === "string" && !!c.trim())
        )
      ),
    ],
    [allPosts]
  )

  const filteredPosts = useMemo(() => {
    let result = allPosts

    if (selectedCategory !== "All") {
      result = result.filter((p) => p.category === selectedCategory)
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(
        (p) =>
          (p.title || "").toLowerCase().includes(q) ||
          (p.excerpt || "").toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q) ||
          (p.tags || []).some((t) => (t || "").toLowerCase().includes(q))
      )
    }

    return result
  }, [allPosts, searchQuery, selectedCategory])

  const featuredPosts = useMemo(
    () => filteredPosts.filter((p) => !!p.featured),
    [filteredPosts]
  )

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 },
    },
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-spin h-10 w-10 border-2 border-[#245091] border-t-transparent rounded-full" />
      </div>
    )
  }

  const featuredMain = featuredPosts[0]
  const featuredSecondary = featuredPosts.slice(1, 4)

  return (
    <div className="flex min-h-[100dvh] flex-col font-sans bg-[#F8FAFC]">

      {/* ─────────────────── CINEMATIC HERO ─────────────────── */}
      <section className="relative w-full min-h-[62vh] flex items-end pb-16 overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img
            src="/hero background photos/blog.png"
            alt="Blog Hero"
            className="w-full h-full object-cover"
          />
          {/* Dark gradient overlay — heavier at bottom for text legibility */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/50 to-black/80" />
        </div>

        {/* Hero Content */}
        <div className="container px-4 md:px-8 relative z-10 pt-28">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl"
          >
            {/* Label */}
            <div className="inline-flex items-center gap-2 text-sm font-semibold tracking-widest text-gray-300 uppercase mb-6">
              <BookOpen className="size-4 text-[#245091]" />
              DiracAI Journal
            </div>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-light tracking-tight text-white mb-6 leading-tight">
              Insights &{" "}
              <span className="font-semibold text-white">Ideas</span>
            </h1>

            <p className="text-xl md:text-2xl text-gray-200 mb-10 leading-relaxed max-w-2xl">
              Tutorials, case studies, and thoughts on technology, AI innovation, and digital transformation.
            </p>

            {/* Stats row */}
            <div className="flex flex-wrap gap-8">
              {[
                { label: "Articles", value: allPosts.length },
                { label: "Categories", value: categories.length - 1 },
                { label: "Featured", value: allPosts.filter(p => p.featured).length },
              ].map((stat, i) => (
                <div key={i} className="text-left">
                  <div className="text-3xl font-bold text-white">{stat.value}</div>
                  <div className="text-xs font-medium text-gray-400 uppercase tracking-wider mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─────────────────── STICKY FILTER BAR ─────────────────── */}
      <section className="w-full py-5 border-b bg-white/95 backdrop-blur sticky top-0 z-30 shadow-sm">
        <div className="container px-4 md:px-8 flex flex-col md:flex-row gap-4 justify-between items-center">
          {/* Search */}
          <div className="flex items-center gap-2 w-full md:w-[380px]">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
              <Input
                placeholder="Search articles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 rounded-lg border-gray-200 focus:border-[#245091] focus:ring-[#245091]/20"
              />
            </div>
            <button
              type="button"
              aria-label="Clear filters"
              className="shrink-0 h-10 w-10 inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition"
              onClick={() => {
                setSearchQuery("")
                setSelectedCategory("All")
              }}
            >
              <Filter className="size-4 text-gray-500" />
            </button>
          </div>

          {/* Categories */}
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 text-sm font-medium rounded-full border transition-all duration-200 ${
                  selectedCategory === cat
                    ? "bg-[#245091] text-white border-[#245091] shadow-sm"
                    : "bg-white text-gray-600 border-gray-200 hover:border-[#245091] hover:text-[#245091]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────── FEATURED SECTION ─────────────────── */}
      {featuredPosts.length > 0 && (
        <section className="py-16">
          <div className="container px-4 md:px-8">
            {/* Section heading */}
            <div className="flex items-end gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold tracking-widest text-[#245091] uppercase mb-1">Editors' Pick</p>
                <h2 className="text-3xl font-light text-gray-900 tracking-tight">
                  Featured <span className="font-semibold">Articles</span>
                </h2>
              </div>
              <div className="flex-1 h-px bg-gray-100 mb-2" />
            </div>

            <div className="grid lg:grid-cols-2 gap-10">
              {/* Main featured */}
              {featuredMain && (
                <Link href={`${blogBase}/${featuredMain.slug}`}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="group cursor-pointer"
                  >
                    <div className="overflow-hidden rounded-none aspect-video bg-gray-100 mb-5">
                      {featuredMain.image ? (
                        <img
                          src={featuredMain.image}
                          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${imagePositionClass(featuredMain.imagePosition)}`}
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#245091]/10 to-[#245091]/5" />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400 mb-3">
                      {featuredMain.category && (
                        <span className="px-3 py-1 bg-[#245091] text-white text-xs font-semibold uppercase tracking-wider">
                          {featuredMain.category}
                        </span>
                      )}
                      {featuredMain.date && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="size-3.5" />
                          {featuredMain.date}
                        </span>
                      )}
                      {typeof featuredMain.readingTime === "number" && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" />
                          {featuredMain.readingTime} min read
                        </span>
                      )}
                    </div>

                    {featuredMain.title && (
                      <h3 className="text-2xl font-semibold text-gray-900 leading-snug mb-3 group-hover:text-[#245091] transition-colors">
                        {featuredMain.title}
                      </h3>
                    )}
                    {featuredMain.excerpt && (
                      <p className="text-gray-500 text-sm leading-relaxed line-clamp-3 mb-4">
                        {featuredMain.excerpt}
                      </p>
                    )}

                    {(featuredMain.author?.name || featuredMain.author?.avatar) && (
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Avatar className="size-7">
                          {featuredMain.author?.avatar && <AvatarImage src={featuredMain.author.avatar} />}
                          {featuredMain.author?.name && <AvatarFallback>{featuredMain.author.name[0]}</AvatarFallback>}
                        </Avatar>
                        <div>
                          <p className="font-medium text-gray-700">{featuredMain.author.name}</p>
                          {featuredMain.author?.role && <p className="text-gray-400">{featuredMain.author.role}</p>}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </Link>
              )}

              {/* Secondary featured list */}
              <div className="flex flex-col gap-5">
                {featuredSecondary.map((p, idx) => (
                  <Link key={p.slug} href={`${blogBase}/${p.slug}`}>
                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: idx * 0.1 }}
                      className="group flex gap-5 p-4 border border-gray-100 bg-white hover:border-[#245091]/30 hover:shadow-md transition-all duration-300"
                    >
                      <div className="size-24 overflow-hidden shrink-0 bg-gray-100">
                        {p.image ? (
                          <img
                            src={p.image}
                            className={`size-24 object-cover group-hover:scale-105 transition-transform duration-500 ${imagePositionClass(p.imagePosition)}`}
                          />
                        ) : (
                          <div className="size-24 bg-gradient-to-br from-[#245091]/10 to-[#245091]/5" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1.5 py-1">
                        {p.category && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#245091]">
                            {p.category}
                          </span>
                        )}
                        <h4 className="font-semibold text-gray-900 leading-snug line-clamp-2 group-hover:text-[#245091] transition-colors">
                          {p.title}
                        </h4>
                        <p className="text-sm text-gray-400 line-clamp-2">{p.excerpt}</p>
                        {p.date && (
                          <p className="text-xs text-gray-400 flex items-center gap-1">
                            <CalendarDays className="size-3" /> {p.date}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  </Link>
                ))}

                {filteredPosts.length > 0 && (
                  <div className="pt-2">
                    <Link
                      href="#all-articles"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#245091] hover:gap-3 transition-all"
                    >
                      View All Articles
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ─────────────────── ALL ARTICLES GRID ─────────────────── */}
      <section id="all-articles" className="scroll-mt-24 pt-20 pb-20 bg-gray-50">
        <div className="container px-4 md:px-8">
          {/* Section heading */}
          <div className="flex items-end gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-widest text-[#245091] uppercase mb-1">
                {selectedCategory !== "All" ? selectedCategory : "All Topics"}
              </p>
              <h2 className="text-3xl font-light text-gray-900 tracking-tight">
                All <span className="font-semibold">Articles</span>
                <span className="ml-3 text-sm font-normal text-gray-400">({filteredPosts.length})</span>
              </h2>
            </div>
            <div className="flex-1 h-px bg-gray-200 mb-2" />
          </div>

          <AnimatePresence>
            {filteredPosts.length > 0 ? (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {filteredPosts.map((post) => (
                  <motion.div key={post.slug} variants={itemVariants}>
                    <Link href={`${blogBase}/${post.slug}`}>
                      <div className="group bg-transparent hover:bg-white hover:shadow-lg transition-all duration-300 overflow-hidden">
                        {/* Image */}
                        <div className="aspect-video overflow-hidden bg-gray-100">
                          {post.image ? (
                            <img
                              src={post.image}
                              className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${imagePositionClass(post.imagePosition)}`}
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-[#245091]/10 to-gray-100 flex items-center justify-center">
                              <BookOpen className="size-10 text-[#245091]/20" />
                            </div>
                          )}
                        </div>

                        {/* Content */}
                        <div className="p-6 flex flex-col gap-3">
                          <div className="flex flex-wrap gap-2">
                            {post.category && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#245091]">
                                {post.category}
                              </span>
                            )}
                            {post.featured && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                                Featured
                              </span>
                            )}
                          </div>

                          <h3 className="font-semibold text-gray-900 leading-snug line-clamp-2 group-hover:text-[#245091] transition-colors">
                            {post.title}
                          </h3>
                          <p className="text-sm text-gray-400 line-clamp-3 leading-relaxed">
                            {post.excerpt}
                          </p>

                          {/* Footer */}
                          <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-50">
                            <div className="flex items-center gap-2 min-w-0">
                              {(post.author?.name || post.author?.avatar) && (
                                <Avatar className="size-6">
                                  {post.author?.avatar && <AvatarImage src={post.author.avatar} />}
                                  {post.author?.name && <AvatarFallback className="text-[10px]">{post.author.name[0]}</AvatarFallback>}
                                </Avatar>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-gray-600 truncate">{post.author?.name}</p>
                                {post.date && (
                                  <p className="text-[11px] text-gray-400">{post.date}</p>
                                )}
                              </div>
                            </div>
                            <span className="text-xs font-semibold text-[#245091] inline-flex items-center gap-1 shrink-0 group-hover:gap-2 transition-all">
                              Read <ArrowRight className="size-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <div className="text-center py-24">
                <div className="w-16 h-16 rounded-full bg-[#245091]/10 flex items-center justify-center mx-auto mb-5">
                  <Search className="size-7 text-[#245091]/50" />
                </div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No articles found</h3>
                <p className="text-gray-400 text-sm mb-6">Try adjusting your search or category filter.</p>
                <button
                  className="px-6 py-2.5 bg-[#245091] text-white text-sm font-semibold rounded-lg hover:bg-[#245091]/90 transition"
                  onClick={() => {
                    setSearchQuery("")
                    setSelectedCategory("All")
                  }}
                >
                  Clear Filters
                </button>
              </div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full border-t bg-white relative z-20">
        <div className="container px-4 py-10 md:px-6 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-4">
            {/* Company Info */}
            <div className="lg:col-span-1">
              <div className="flex items-center gap-2 font-bold mb-4">
                <img
                  src="/logo.png"
                  alt="DiracAI Logo"
                  className="size-8 rounded-lg object-cover"
                />
                <span>DiracAI</span>
              </div>
              <p className="text-sm text-gray-500 mb-6">Our insights to your inbox</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="Your Email..."
                  className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-[#245091]"
                />
                <button className="px-4 py-2 bg-[#245091] text-white rounded-md text-sm font-medium hover:bg-[#245091]/90 transition-colors">Send</button>
              </div>
            </div>

            {/* Our Company */}
            <div>
              <h4 className="text-sm font-bold mb-4">Our Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/about" className="text-gray-500 hover:text-gray-900 transition-colors">
                    About DiracAI
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Blog
                  </Link>
                </li>
                <li>
                  <Link href="/team" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Career
                  </Link>
                </li>
                <li>
                  <Link href="/holidays" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Holidays
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-service" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link href="/refund-policy" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Refund & Returns Policy
                  </Link>
                </li>
              </ul>
            </div>

            {/* Our Products */}
            <div>
              <h4 className="text-sm font-bold mb-4">Our Products</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="#" className="text-gray-500 hover:text-gray-900 transition-colors">
                    DashoApp
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Learning Management System
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Institute Management System
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Exam Management System
                  </Link>
                </li>
              </ul>
            </div>

            {/* Our Services */}
            <div>
              <h4 className="text-sm font-bold mb-4">Our Services</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/it-services" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Custom Web Development
                  </Link>
                </li>
                <li>
                  <Link href="/it-services" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Mobile Development
                  </Link>
                </li>
                <li>
                  <Link
                    href="/digital-marketing"
                    className="text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Digital Marketing Services
                  </Link>
                </li>
                <li>
                  <Link href="/it-services" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Database Management
                  </Link>
                </li>
                <li>
                  <Link href="/it-services" className="text-gray-500 hover:text-gray-900 transition-colors">
                    EdTech Platform Development
                  </Link>
                </li>
                <li>
                  <Link href="/it-services" className="text-gray-500 hover:text-gray-900 transition-colors">
                    Data Analytics Solutions
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Contact Info */}
          <div className="border-t border-gray-100 pt-8 mt-8">
            <h4 className="text-sm font-bold mb-4">Contact Us</h4>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex items-start gap-3">
                <MapPin className="size-5 text-[#245091] mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium text-gray-900">INDIA (Bhubaneswar)</p>
                  <p className="text-gray-500">
                    HIG-306, K-5, Kalinga Vihar,
                    <br />
                    Bhubaneswar, Odisha, India
                    <br />
                    Pin: 751007
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="size-5 text-[#245091] flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium text-gray-900">Phone</p>
                  <p className="text-gray-500">+91 7008639757</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="size-5 text-[#245091] flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium text-gray-900">Email</p>
                  <p className="text-gray-500">contact@diracai.com</p>
                </div>
              </div>
            </div>
          </div>

          {/* Copyright */}
          <div className="flex flex-col gap-4 sm:flex-row justify-between items-center border-t border-gray-100 pt-8 mt-8">
            <p className="text-xs text-gray-500">© 2024 DiracAI. All Rights Reserved.</p>
            <div className="flex gap-4">
              <Link href="#" className="text-xs text-gray-500 hover:text-gray-900 transition-colors">
                Refund Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
