"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";

/** Плавное появление снизу. Уважает «меньше движения». */
export function FadeIn({ delay = 0, ...props }: HTMLMotionProps<"div"> & { delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.5, delay, ease: [0.2, 0.8, 0.2, 1] }}
      {...props}
    />
  );
}

/** Карточка, которая слегка наклоняется за курсором (3D-эффект). */
export function TiltCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      whileHover={reduce ? undefined : { y: -4, rotateX: 2, rotateY: -2 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      style={{ transformPerspective: 900 }}
    >
      {children}
    </motion.div>
  );
}
