"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

export default function RootTemplate({ children }: { children: React.ReactNode }) {
  if (usePathname() === "/") return <>{children}</>;
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: "blur(10px)", y: -15 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="h-full w-full"
    >
      {children}
    </motion.div>
  );
}

