"use client"

import { motion } from "framer-motion"
import {
  Calendar, Sparkles, PartyPopper, Flame, Heart,
  Star, Zap, Gift, Crown, Music, Phone, Mail, MapPin,
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"

// Holiday icon map using only lucide SVG icons — no emojis
const holidays = [
  { date: "1st Jan", name: "New Year's Day", icon: PartyPopper, description: "Start the year with joy and celebrations!", accent: "#7C3AED" },
  { date: "26th Jan", name: "Republic Day", icon: Star, description: "Celebrating India's Constitution", accent: "#F97316" },
  { date: "15th Feb", name: "Mahashivratri", icon: Flame, description: "The Great Night of Lord Shiva", accent: "#3B82F6" },
  { date: "4th Mar", name: "Holi", icon: Sparkles, description: "Festival of Colors and Spring", accent: "#EC4899" },
  { date: "16th Jul", name: "Rath Yatra", icon: Crown, description: "Chariot Festival of Lord Jagannath", accent: "#F59E0B" },
  { date: "15th Aug", name: "Independence Day", icon: Star, description: "Celebrating Freedom and Unity", accent: "#245091" },
  { date: "14th Sept", name: "Ganesh Chaturthi", icon: Gift, description: "Birthday of Lord Ganesha", accent: "#EF4444" },
  { date: "2nd Oct", name: "Mahatma Gandhi Jayanti", icon: Heart, description: "Celebrating Peace and Non-Violence", accent: "#10B981" },
  { date: "20th Oct", name: "Dussehra", icon: Zap, description: "Victory of Good over Evil", accent: "#D97706" },
  { date: "8th Nov", name: "Diwali", icon: Flame, description: "Festival of Lights", accent: "#F59E0B" },
  { date: "25th Dec", name: "Christmas", icon: Gift, description: "Celebrating Joy and Giving", accent: "#16A34A" },
]

export default function HolidaysPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F8FAFC]">

      {/* ── CINEMATIC HERO ── */}
      <section className="relative w-full min-h-[62vh] flex items-end pb-16 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src="/hero background photos/team.png" alt="Holidays Hero" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/50 to-black/80" />
        </div>
        <div className="container px-4 md:px-8 relative z-10 pt-28">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-sm font-semibold tracking-widest text-gray-300 uppercase mb-6">
              <Calendar className="size-4 text-[#245091]" />
              Company Calendar
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-light tracking-tight text-white mb-6 leading-tight">
              DiracAI{" "}
              <span className="font-semibold">Holidays</span>
            </h1>
            <p className="text-xl text-gray-200 mb-10 leading-relaxed max-w-2xl">
              Celebrate life, culture, and joy together. Here are our official company holidays for the year.
            </p>
            <div className="flex flex-wrap gap-8">
              {[
                { label: "Holidays / Year", value: "11" },
                { label: "Countries Covered", value: "3" },
                { label: "Paid Days Off", value: "11+" },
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

      {/* ── YEAR TOGGLE + HOLIDAY LIST ── */}
      <section className="relative w-full py-20 bg-[#F8FAFC]">
        {/* Subtle Background Image */}
        <div className="absolute inset-0 z-0 opacity-[0.05] pointer-events-none">
          <img src="/hero background photos/gallery.png" alt="Background pattern" className="w-full h-full object-cover" />
        </div>
        <div className="container px-4 md:px-8 relative z-10">

          {/* Section heading + year toggle */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-semibold tracking-widest text-[#245091] uppercase mb-1">Official Holidays</p>
              <h2 className="text-3xl font-light text-gray-900">
                Holiday <span className="font-semibold">Calendar</span>
              </h2>
            </div>
          </div>

          {/* Holiday cards grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-0 border-t border-l border-gray-200">
              {holidays.map((holiday, i) => {
                const Icon = holiday.icon
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="group border-b border-r border-gray-200 bg-white hover:bg-white hover:shadow-lg transition-all duration-300 p-6 flex flex-col gap-4"
                  >
                    {/* Icon + date */}
                    <div className="flex items-start justify-between">
                      <div
                        className="w-11 h-11 flex items-center justify-center transition-colors duration-300"
                        style={{ backgroundColor: `${holiday.accent}15`, color: holiday.accent }}
                      >
                        <Icon className="size-5" />
                      </div>
                      <span
                        className="text-xs font-bold uppercase tracking-wider px-2.5 py-1"
                        style={{ backgroundColor: `${holiday.accent}12`, color: holiday.accent }}
                      >
                        {holiday.date}
                      </span>
                    </div>

                    {/* Name + description */}
                    <div>
                      <h3
                        className="text-base font-semibold text-gray-900 mb-1 group-hover:transition-colors"
                        style={{ color: undefined }}
                      >
                        {holiday.name}
                      </h3>
                      <p className="text-sm text-gray-400 leading-relaxed">{holiday.description}</p>
                    </div>

                    {/* Bottom accent bar */}
                    <div
                      className="h-0.5 w-0 group-hover:w-full transition-all duration-500 mt-auto"
                      style={{ backgroundColor: holiday.accent }}
                    />
                  </motion.div>
                )
              })}
          </div>
        </div>
      </section>

      {/* ── STATS STRIP ── */}
      <section className="w-full py-16 bg-white border-t border-gray-100">
        <div className="container px-4 md:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-0 border border-gray-100">
            {[
              { number: "11", label: "Holidays / Year", icon: Calendar },
              { number: "100%", label: "Paid Days Off", icon: Star },
              { number: "3", label: "Countries", icon: Heart },
              { number: "∞", label: "Happy Moments", icon: Sparkles },
            ].map((stat, i) => {
              const Icon = stat.icon
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="group border-r border-b border-gray-100 last:border-r-0 p-8 text-center hover:bg-[#245091] transition-all duration-300"
                >
                  <div className="w-10 h-10 flex items-center justify-center bg-[#245091]/10 text-[#245091] group-hover:bg-white/20 group-hover:text-white transition-colors mx-auto mb-4">
                    <Icon className="size-5" />
                  </div>
                  <div className="text-3xl font-bold text-gray-900 group-hover:text-white mb-1">{stat.number}</div>
                  <div className="text-xs font-medium text-gray-400 group-hover:text-white/70 uppercase tracking-wider">{stat.label}</div>
                </motion.div>
              )
            })}
          </div>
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
