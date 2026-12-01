"use client";

import { motion } from "framer-motion";
import { FlaskConical, Calendar, Clock, Rocket } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MapPin, Phone, Mail } from "lucide-react";

export default function ResearchPage() {
  const sectionFade = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
    },
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      {/* HERO SECTION */}
      <section className="relative w-full min-h-[60vh] md:min-h-[70vh] flex items-center justify-start overflow-hidden bg-black">
        {/* Background Image */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[url('/hero%20background%20photos/R%26D.png')] bg-cover bg-center bg-no-repeat" />
          <div className="absolute inset-0 bg-black/70" />
        </div>

        <div className="container px-4 md:px-6 relative z-10 pt-20">
          <motion.div
            initial={{ opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="text-left max-w-4xl"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-400 uppercase mb-6 flex items-center gap-2">
              Future Innovations
            </p>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-light mb-8 text-white leading-tight">
              Research &{" "}
              <span className="block sm:inline bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">
                Development
              </span>
            </h1>

            <p className="text-xl md:text-2xl text-gray-200 mb-8 leading-relaxed max-w-3xl">
              Building the future of educational technology through cutting-edge research and innovation.
            </p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="inline-flex items-center gap-3 px-6 py-3 bg-white/10 rounded-full border border-white/20 backdrop-blur-sm"
            >
              <Clock className="size-5 text-blue-400" />
              <span className="text-white font-semibold">Launching Soon</span>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-lg text-gray-400 max-w-2xl mt-8"
            >
              Our R&D division is currently working behind the scenes on revolutionary AI-powered educational solutions. 
              We're preparing to unveil groundbreaking research that will transform how institutions teach and students learn.
            </motion.p>
          </motion.div>
        </div>
      </section>

      
      {/* CTA SECTION */}
      <section className="w-full py-20 bg-gradient-to-br from-primary/5 to-blue-50">
        <div className="container px-4 md:px-6">
          <motion.div
            variants={sectionFade}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-center max-w-2xl mx-auto"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Interested in Our Research?
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              Partner with us, contribute to our studies, or simply stay updated with our latest breakthroughs.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/contact">
                <Button size="lg" variant="default" className="rounded-full px-8">
                  Schedule a Research Briefing
                </Button>
              </Link>
              {/* <Link href="/subscribe">
                <Button size="lg" variant="outline" className="rounded-full px-8">
                  Subscribe to Updates
                </Button>
              </Link> */}
            </div>
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="w-full border-t bg-background/95 backdrop-blur-sm">
        <div className="container px-4 py-10 md:px-6 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-4">
            {/* Company Info */}
            <div className="lg:col-span-1">
              <div className="flex items-center gap-2 font-bold mb-4">
                <div className="relative size-8">
                  <Image
                    src="/logo.png"
                    alt="DiracAI Logo"
                    width={32}
                    height={32}
                    className="rounded-lg object-cover"
                    loading="lazy"
                  />
                </div>
                <span>DiracAI</span>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Our insights to your inbox
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="Your Email..."
                  className="flex-1 px-3 py-2 text-sm border border-border rounded-md bg-background"
                />
                <Button size="sm">Send</Button>
              </div>
            </div>

            {/* Our Company */}
            <div>
              <h4 className="text-sm font-bold mb-4">Our Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    href="/about"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    About DiracAI
                  </Link>
                </li>
                <li>
                  <Link
                    href="/blog"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Blog
                  </Link>
                </li>
                <li>
                  <Link
                    href="/team"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Career
                  </Link>
                </li>
                <li>
                  <Link
                    href="/holidays"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Holidays
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact" 
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy-policy"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms-and-conditions"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link
                    href="/refund-policy"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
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
                  <Link
                    href="#"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    DashoApp
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Learning Management System
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Institute Management System
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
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
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Custom Web Development
                  </Link>
                </li>
                <li>
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Mobile Development
                  </Link>
                </li>
                <li>
                  <Link
                    href="/digital-marketing"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Digital Marketing Services
                  </Link>
                </li>
                <li>
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Database Management
                  </Link>
                </li>
                <li>
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    EdTech Platform Development
                  </Link>
                </li>
                <li>
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Data Analytics Solutions
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Contact Info */}
          <div className="border-t border-border/40 pt-8 mt-8">
            <h4 className="text-sm font-bold mb-4">Contact Us</h4>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex items-start gap-3">
                <MapPin className="size-5 text-primary mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium">INDIA (Bhubaneswar)</p>
                  <p className="text-muted-foreground">
                    HIG-306, K-5, Kalinga Vihar,
                    <br />
                    Bhubaneswar, Odisha, India
                    <br />
                    Pin: 751007
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="size-5 text-primary flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium">Phone</p>
                  <p className="text-muted-foreground">+91 7008639757</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="size-5 text-primary flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium">Email</p>
                  <p className="text-muted-foreground">contact@diracai.com</p>
                </div>
              </div>
            </div>
          </div>

          {/* Copyright */}
          <div className="flex flex-col gap-4 sm:flex-row justify-between items-center border-t border-border/40 pt-8 mt-8">
            <p className="text-xs text-muted-foreground">
              © 2024 DiracAI. All Rights Reserved.
            </p>
            <div className="flex gap-4">
              <Link
                href="#"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Refund Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
