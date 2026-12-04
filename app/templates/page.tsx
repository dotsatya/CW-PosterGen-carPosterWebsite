import type { Metadata } from "next";
import { TemplatesCurvedGallery } from "@/components/templates/TemplatesCurvedGallery";

export const metadata: Metadata = {
  title: "Poster Templates — 3D Curved Gallery & Catalog",
  description:
    "Walk through our 3D curved automotive gallery corridor or filter all 29 bespoke AI poster templates.",
};

export default function TemplatesPage() {
  return <TemplatesCurvedGallery />;
}
