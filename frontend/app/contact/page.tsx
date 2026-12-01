"use client";
import { API_URL } from "@/lib/config";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Mail, Phone, MapPin, Send, CheckCircle2, AlertCircle,
  Clock, ArrowRight, Linkedin, Twitter, Instagram,
  Facebook, Youtube, MessageCircle,
} from "lucide-react";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const formSchema = z.object({
  firstName: z.string().min(2, { message: "First name must be at least 2 characters" }),
  lastName: z.string().min(2, { message: "Last name must be at least 2 characters" }),
  email: z.string().email({ message: "Please enter a valid email address" }),
  subject: z.string().min(5, { message: "Subject must be at least 5 characters" }),
  message: z.string().min(10, { message: "Message must be at least 10 characters" }),
});
type FormValues = z.infer<typeof formSchema>;

const officeLocations = [
  {
    id: "bhubaneswar",
    name: "India Office (HQ)",
    address: "HIG-306, K-5, Kalinga Vihar, Bhubaneswar, Odisha, India, Pin: 751007",
    phone: "+91 7008639757",
    email: "contact@diracai.com",
    mapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d14972.844326209446!2d85.73700368483433!3d20.250078769108708!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a19a9006bdcf29f%3A0x7c1d8c0f9a0d2cf2!2sDiracAI%20Services!5e0!3m2!1sen!2sin!4v1759750289801!5m2!1sen!2sin",
    hours: "Monday – Friday: 9:00 AM – 6:00 PM",
    image: "/image/bhubaneswaroffice.png",
  },
  {
    id: "usa-hackensack",
    name: "Overseas Office (USA)",
    address: "Suite 100, 2 University Plaza Dr, Hackensack, NJ 07601, USA",
    phone: "+1 (201) 657-4984",
    email: "contact@diracai.com",
    mapUrl: "https://www.google.com/maps?q=Suite+100,+2+University+Plaza+Dr,+Hackensack,+NJ+07601&output=embed",
    hours: "Monday – Sunday: 10:00 AM – 7:00 PM",
    image: "/image/Hackensan .png",
  },
  // {
  //   id: "canada-stratford",
  //   name: "Canada Office (Stratford)",
  //   address: "Unit 16-15 Kappele Circle, Stratford, Ontario, N5A 5M1, Canada",
  //   phone: "+1 514 462 8949",
  //   email: "contact@diracai.com",
  //   mapUrl: "https://www.google.com/maps?q=Unit+16-+15+Kappele+Circle,+Stratford,+Ontario,+N5A+5M1&output=embed",
  //   hours: "Monday – Friday: 9:00 AM – 6:00 PM",
  //   image: "/placeholder.jpg",
  // },
];

const faqs = [
  { question: "What makes your approach different from other agencies?", answer: "We focus on solving business problems first, not just building software. Our solutions are aligned with measurable outcomes like performance, scalability, and ROI." },
  { question: "How long does a typical project take to complete?", answer: "Timelines depend on scope. MVPs typically take 8–12 weeks, while full-scale platforms range from 3–6 months with clear milestones and sprint-based delivery." },
  { question: "Do you offer ongoing support after project completion?", answer: "Yes. We provide flexible post-launch support including monitoring, security updates, performance optimization, and feature enhancements." },
  { question: "Can you work with our existing team and technologies?", answer: "Absolutely. We frequently collaborate with in-house teams and integrate seamlessly with existing systems, tools, and technology stacks." },
];

export default function ContactPage() {
  const [formStatus, setFormStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [activeOffice, setActiveOffice] = useState("bhubaneswar");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { firstName: "", lastName: "", email: "", subject: "", message: "" },
  });

  const onSubmit = async (data: any) => {
    setFormStatus("submitting");
    try {
      const payload = {
        first_name: data.firstName,
        last_name: data.lastName,
        email: data.email,
        subject: data.subject,
        message: data.message,
      };
      const response = await fetch(`${API_URL}/api/contact/submit/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (response.ok) { setFormStatus("success"); form.reset(); }
      else { setFormStatus("error"); console.error("Submission error:", result.error); }
    } catch (error) {
      console.error("Network error:", error);
      setFormStatus("error");
    }
  };

  const currentOffice = officeLocations.find(o => o.id === activeOffice) || officeLocations[0];

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F8FAFC]">

      {/* ── CINEMATIC HERO ── */}
      <section className="relative w-full min-h-[60vh] flex items-end pb-16 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src="/hero background photos/about.png" alt="Contact Hero" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/50 to-black/80" />
        </div>
        <div className="container px-4 md:px-8 relative z-10 pt-28">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-sm font-semibold tracking-widest text-gray-300 uppercase mb-6">
              <Mail className="size-4 text-[#245091]" />
              Get In Touch
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-light tracking-tight text-white mb-6 leading-tight">
              Let's Start a{" "}
              <span className="font-semibold">Conversation</span>
            </h1>
            <p className="text-xl text-gray-200 mb-10 leading-relaxed max-w-2xl">
              Have a project in mind? We'd love to hear from you and discuss how we can bring your ideas to life.
            </p>
            <div className="flex flex-wrap gap-8">
              {[
                { label: "Offices", value: "3" },
                { label: "Response Time", value: "24h" },
                { label: "Countries", value: "3+" },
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

      {/* ── QUICK CONTACT CARDS ── */}
      <section className="w-full py-16 bg-white">
        <div className="container px-4 md:px-8">
          <div className="grid gap-0 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-gray-100">
            {[
              {
                icon: <MapPin className="size-6" />, title: "Visit Our Office",
                detail: "HIG-306, K-5, Kalinga Vihar,\nBhubaneswar, Odisha, India",
                action: "Get Directions", href: "https://maps.app.goo.gl/acXXt5NCVaeVR5cu6",
              },
              {
                icon: <Phone className="size-6" />, title: "Call Us",
                detail: "+91 7008639757\nMon–Fri: 9:00 AM – 6:00 PM",
                action: "Call Now", href: "tel:+917008639757",
              },
              {
                icon: <Mail className="size-6" />, title: "Email Us",
                detail: "contact@diracai.com\nWe reply within 24 hours",
                action: "Send Email", href: "mailto:contact@diracai.com",
              },
              {
                icon: <MessageCircle className="size-6" />, title: "WhatsApp",
                detail: "+91 7008639757\nQuick responses guaranteed",
                action: "Message Us", href: "https://wa.me/917008639757",
              },
            ].map((card, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="group border-r border-b border-gray-100 last:border-r-0 p-8 bg-white hover:bg-[#245091] transition-all duration-300 flex flex-col"
              >
                <div className="w-12 h-12 flex items-center justify-center bg-[#245091]/10 text-[#245091] group-hover:bg-white/20 group-hover:text-white transition-colors mb-5">
                  {card.icon}
                </div>
                <h3 className="text-base font-semibold text-gray-900 group-hover:text-white mb-2">{card.title}</h3>
                <p className="text-sm text-gray-500 group-hover:text-white/70 whitespace-pre-line leading-relaxed mb-6 flex-1">{card.detail}</p>
                <Link href={card.href} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#245091] group-hover:text-white transition-colors">
                  {card.action} <ArrowRight className="size-4" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FORM + MAP ── */}
      <section className="w-full py-20 bg-[#F8FAFC]">
        <div className="container px-4 md:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-start">

            {/* Contact Form */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
              <p className="text-xs font-semibold tracking-widest text-[#245091] uppercase mb-2">Send a Message</p>
              <h2 className="text-3xl font-light text-gray-900 mb-2">
                We'd Love to <span className="font-semibold">Hear from You</span>
              </h2>
              <p className="text-gray-400 text-sm mb-8">Fill out the form and our team will get back to you promptly.</p>

              <div className="bg-white p-8 shadow-sm">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="firstName" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold uppercase tracking-wider text-gray-500">First Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John" {...field} className="rounded-none border-gray-200 focus:border-[#245091] focus:ring-0 h-11" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="lastName" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold uppercase tracking-wider text-gray-500">Last Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Doe" {...field} className="rounded-none border-gray-200 focus:border-[#245091] focus:ring-0 h-11" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold uppercase tracking-wider text-gray-500">Email</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="john@example.com" {...field} className="rounded-none border-gray-200 focus:border-[#245091] focus:ring-0 h-11" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="subject" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold uppercase tracking-wider text-gray-500">Subject</FormLabel>
                        <FormControl>
                          <Input placeholder="How can we help you?" {...field} className="rounded-none border-gray-200 focus:border-[#245091] focus:ring-0 h-11" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="message" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold uppercase tracking-wider text-gray-500">Message</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Tell us about your project or inquiry..." rows={5} {...field} className="rounded-none border-gray-200 focus:border-[#245091] focus:ring-0 resize-none" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <button type="submit" disabled={formStatus === "submitting"}
                      className="w-full h-12 bg-[#245091] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#245091]/90 transition disabled:opacity-60">
                      {formStatus === "submitting" ? (
                        <><div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> Sending...</>
                      ) : (
                        <><Send className="size-4" /> Send Message</>
                      )}
                    </button>
                  </form>
                </Form>

                <AnimatePresence mode="wait">
                  {formStatus === "success" && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="mt-5 p-4 bg-green-50 border-l-4 border-green-500 flex items-start gap-3">
                      <CheckCircle2 className="size-5 text-green-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-green-800 text-sm">Message Sent!</p>
                        <p className="text-xs text-green-600 mt-0.5">Thank you for reaching out. We'll get back to you soon.</p>
                      </div>
                    </motion.div>
                  )}
                  {formStatus === "error" && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="mt-5 p-4 bg-red-50 border-l-4 border-red-500 flex items-start gap-3">
                      <AlertCircle className="size-5 text-red-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-red-800 text-sm">Something went wrong</p>
                        <p className="text-xs text-red-600 mt-0.5">Please try again or contact us directly.</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>

            {/* Office Tabs + Map */}
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.15 }}>
              <p className="text-xs font-semibold tracking-widest text-[#245091] uppercase mb-2">Our Offices</p>
              <h2 className="text-3xl font-light text-gray-900 mb-2">
                Global <span className="font-semibold">Presence</span>
              </h2>
              <p className="text-gray-400 text-sm mb-8">Visit us at one of our office locations worldwide.</p>

              {/* Office selector tabs */}
              <div className="flex border border-gray-200 mb-0 bg-white">
                {officeLocations.map((office) => (
                  <button
                    key={office.id}
                    onClick={() => setActiveOffice(office.id)}
                    className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider transition-all border-r last:border-r-0 border-gray-200 ${
                      activeOffice === office.id
                        ? "bg-[#245091] text-white"
                        : "bg-white text-gray-500 hover:text-[#245091]"
                    }`}
                  >
                    {office.id === "bhubaneswar" ? "India" : office.id === "usa-hackensack" ? "USA" : "Canada"}
                  </button>
                ))}
              </div>

              <div className="bg-white shadow-sm">
                {/* Office image */}
                <div className="relative h-48 overflow-hidden">
                  <Image src={currentOffice.image || "/placeholder.jpg"} alt={currentOffice.name}
                    width={600} height={300} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute bottom-4 left-5">
                    <h3 className="text-white font-semibold text-lg">{currentOffice.name}</h3>
                  </div>
                </div>

                {/* Office details */}
                <div className="p-6 grid gap-4">
                  {[
                    { icon: <MapPin className="size-4 text-[#245091] shrink-0 mt-0.5" />, label: "Address", value: currentOffice.address },
                    { icon: <Phone className="size-4 text-[#245091] shrink-0 mt-0.5" />, label: "Phone", value: currentOffice.phone },
                    { icon: <Mail className="size-4 text-[#245091] shrink-0 mt-0.5" />, label: "Email", value: currentOffice.email },
                    { icon: <Clock className="size-4 text-[#245091] shrink-0 mt-0.5" />, label: "Hours", value: currentOffice.hours },
                  ].map((item, i) => (
                    <div key={i} className="flex items-start gap-3">
                      {item.icon}
                      <div>
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{item.label}</p>
                        <p className="text-sm text-gray-700 mt-0.5">{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Map */}
                <div className="h-56 border-t border-gray-100">
                  <iframe src={currentOffice.mapUrl} width="100%" height="100%"
                    style={{ border: 0 }} allowFullScreen loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title={`Map – ${currentOffice.name}`}
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="w-full py-20 bg-white">
        <div className="container px-4 md:px-8 max-w-4xl mx-auto">
          <div className="flex items-end gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold tracking-widest text-[#245091] uppercase mb-1">Common Questions</p>
              <h2 className="text-3xl font-light text-gray-900">
                Frequently <span className="font-semibold">Asked Questions</span>
              </h2>
            </div>
            <div className="flex-1 h-px bg-gray-100 mb-2" />
          </div>
          <div className="space-y-0 border-t border-gray-100">
            {faqs.map((faq, index) => (
              <motion.div key={index}
                initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ duration: 0.4, delay: index * 0.05 }}
                className="border-b border-gray-100"
              >
                <details className="group">
                  <summary className="flex cursor-pointer items-center justify-between px-0 py-5 font-semibold text-gray-900 text-sm list-none hover:text-[#245091] transition-colors">
                    {faq.question}
                    <span className="ml-4 text-gray-400 group-open:rotate-180 transition-transform text-xs">▼</span>
                  </summary>
                  <div className="pb-5 text-gray-500 text-sm leading-relaxed">{faq.answer}</div>
                </details>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONNECT / SOCIAL ── */}
      <section className="w-full py-20 bg-[#0f1f3d] relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        <div className="container px-4 md:px-8 relative text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="max-w-3xl mx-auto">
            <p className="text-xs font-semibold tracking-widest text-[#245091] uppercase mb-4">Stay Connected</p>
            <h2 className="text-3xl md:text-4xl font-light text-white mb-4">
              Follow Us on <span className="font-semibold">Social Media</span>
            </h2>
            <p className="text-gray-400 mb-10">Stay updated with the latest news, insights, and announcements.</p>
            <div className="flex flex-wrap justify-center gap-3">
              {[
                { icon: <Linkedin className="size-5" />, label: "LinkedIn", href: "https://www.linkedin.com/company/diracai-services/posts/?feedView=all" },
                { icon: <Twitter className="size-5" />, label: "Twitter", href: "https://x.com/DiracAI1" },
                { icon: <Instagram className="size-5" />, label: "Instagram", href: "https://www.instagram.com/dasho.app/" },
                { icon: <Facebook className="size-5" />, label: "Facebook", href: "https://www.facebook.com/diracai/" },
                { icon: <Youtube className="size-5" />, label: "YouTube", href: "https://www.youtube.com/@DiracAIVlogs" },
              ].map((social, index) => (
                <motion.div key={index}
                  initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }} transition={{ delay: index * 0.08 }}>
                  <Link href={social.href} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 border border-white/20 text-white text-sm font-medium hover:bg-[#245091] hover:border-[#245091] transition-all duration-200">
                    {social.icon} {social.label}
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.div>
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
  );
}
