"use client";

import React from "react";
import { AuthProvider } from "@/lib/auth";
import { StudioProvider } from "@/context/StudioContext";
import { CartProvider } from "@/context/CartContext";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { PosterTransitionProvider } from "@/components/motion/PosterTransitionProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <StudioProvider>
        <CartProvider>
          <PosterTransitionProvider>
            <SmoothScroll>{children}</SmoothScroll>
          </PosterTransitionProvider>
        </CartProvider>
      </StudioProvider>
    </AuthProvider>
  );
}
