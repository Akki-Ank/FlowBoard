"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Magnetic } from "./magnetic";

export function CtaBanner() {
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl px-8 py-14 text-center shadow-[var(--shadow-lifted)] sm:px-16"
          style={{ background: "linear-gradient(120deg, var(--aurora-a), var(--aurora-b) 55%, var(--aurora-c))" }}
        >
          <div className="absolute -top-20 right-0 size-64 rounded-full bg-white/10 blur-3xl" aria-hidden />
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Bring your team&rsquo;s ideas to one board
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-white/85">
            Free to start. No credit card. Your first workspace is ready in under a minute.
          </p>
          <div className="mt-8 flex justify-center">
            <Magnetic>
              <Button size="lg" className="bg-white text-slate-900 shadow-lg hover:bg-white/90" asChild>
                <Link href="/register">
                  Create your workspace
                  <ArrowRight />
                </Link>
              </Button>
            </Magnetic>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
