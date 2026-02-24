"use client";

import { motion } from "framer-motion";

export function AuroraBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-background" />

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(0,0,0,0.06),transparent_55%)]" />

      <motion.div
        className="absolute -top-48 left-1/2 h-[620px] w-[620px] -translate-x-1/2 rounded-full blur-3xl
                   bg-gradient-to-tr from-blue-600/22 via-sky-500/14 to-indigo-500/14 mix-blend-multiply"
        animate={{ y: [0, 14, 0], scale: [1, 1.03, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        className="absolute top-20 -left-52 h-[560px] w-[560px] rounded-full blur-3xl
                   bg-gradient-to-tr from-cyan-500/14 via-sky-500/14 to-blue-600/14 mix-blend-multiply"
        animate={{ x: [0, 18, 0], y: [0, -10, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        className="absolute -bottom-64 right-[-220px] h-[760px] w-[760px] rounded-full blur-3xl
                   bg-gradient-to-tr from-indigo-600/16 via-blue-600/14 to-cyan-500/14 mix-blend-multiply"
        animate={{ y: [0, -16, 0], scale: [1, 1.02, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(to_right,rgba(15,23,42,0.10)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.10)_1px,transparent_1px)] [background-size:48px_48px]" />

      <div className="absolute inset-0 opacity-[0.035] [background-image:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%222%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22200%22 height=%22200%22 filter=%22url(%23n)%22 opacity=%220.35%22/%3E%3C/svg%3E')]"></div>
    </div>
  );
}
