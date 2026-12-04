"use client";

import React from "react";
import { AuthProvider } from "@/lib/auth";
import { StudioProvider } from "@/context/StudioContext";
import { CartProvider } from "@/context/CartContext";
import { SmoothScroll } from "@/components/motion/SmoothScroll";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <StudioProvider>
        <CartProvider>
          <SmoothScroll>{children}</SmoothScroll>
        </CartProvider>
      </StudioProvider>
    </AuthProvider>
  );
}
