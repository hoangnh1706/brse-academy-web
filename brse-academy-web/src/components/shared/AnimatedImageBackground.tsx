"use client"

import React from "react"
import { motion } from "framer-motion"

// Using the 5 landing images available in the public directory
const baseImages = [
  "/landing1.jpg",
  "/landing2.jpg",
  "/landing3.jpg",
  "/landing4.png",
  "/landing5.png",
]

// To make a seamless infinite loop, we duplicate the array.
// When the container scrolls up by 50% (the height of one array), it resets to 0.
const column1 = [...baseImages, ...baseImages]
const column2 = [...baseImages.slice().reverse(), ...baseImages.slice().reverse()]
const column3 = [...baseImages, ...baseImages]

export function AnimatedImageBackground() {
  return (
    <div className="absolute inset-0 z-0 overflow-hidden opacity-100 dark:opacity-40 pointer-events-none">
      {/* Container rotated to give a dynamic feel like the design */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vw] h-[150vh] rotate-[-12deg] flex gap-4 sm:gap-8 justify-center items-center">
        
        {/* Column 1 - Scrolling UP */}
        <motion.div 
          className="flex flex-col gap-4 sm:gap-8 w-48 sm:w-64 md:w-80 shrink-0"
          animate={{ y: ["0%", "-50%"] }}
          transition={{ repeat: Infinity, ease: "linear", duration: 40 }}
        >
          {column1.map((src, i) => (
            <img key={i} src={src} alt="" className="w-full h-[250px] sm:h-[400px] object-cover rounded-3xl shadow-2xl" />
          ))}
        </motion.div>

        {/* Column 2 - Scrolling DOWN */}
        <motion.div 
          className="flex flex-col gap-4 sm:gap-8 w-48 sm:w-64 md:w-80 shrink-0"
          animate={{ y: ["-50%", "0%"] }}
          transition={{ repeat: Infinity, ease: "linear", duration: 50 }}
        >
          {column2.map((src, i) => (
            <img key={i} src={src} alt="" className="w-full h-[200px] sm:h-[300px] object-cover rounded-3xl shadow-2xl" />
          ))}
        </motion.div>

        {/* Column 3 - Scrolling UP */}
        <motion.div 
          className="flex flex-col gap-4 sm:gap-8 w-48 sm:w-64 md:w-80 shrink-0 hidden md:flex"
          animate={{ y: ["0%", "-50%"] }}
          transition={{ repeat: Infinity, ease: "linear", duration: 45 }}
        >
          {column3.map((src, i) => (
            <img key={i} src={src} alt="" className="w-full h-[300px] sm:h-[350px] object-cover rounded-3xl shadow-2xl" />
          ))}
        </motion.div>
        
        {/* Column 4 - Scrolling DOWN (For ultra-wide screens) */}
        <motion.div 
          className="flex flex-col gap-4 sm:gap-8 w-48 sm:w-64 md:w-80 shrink-0 hidden lg:flex"
          animate={{ y: ["-50%", "0%"] }}
          transition={{ repeat: Infinity, ease: "linear", duration: 55 }}
        >
          {column2.map((src, i) => (
            <img key={i} src={src} alt="" className="w-full h-[250px] sm:h-[350px] object-cover rounded-3xl shadow-2xl" />
          ))}
        </motion.div>
      </div>
      
      {/* Softened Gradient Overlays to blend with background but not obscure completely */}
      <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-background/10 to-transparent dark:from-background dark:via-background/40" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-transparent to-transparent dark:from-background/80" />
    </div>
  )
}
