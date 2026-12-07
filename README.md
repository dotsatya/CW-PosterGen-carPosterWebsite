# POSTER GEN — Bespoke Automotive Art & Fine Art Prints

An automotive poster storefront and bespoke AI design studio built with Next.js App Router, Three.js, GSAP, Framer Motion, Lenis smooth scrolling, and Tailwind CSS. Users can explore 29 curated poster editions in an interactive 3D curved WebGL gallery passage or filterable catalog grid, inspect museum-grade print configurations, and transform their own car photographs into framed fine-art posters.

---

## Key Features

### 1. Landing Experience (`/`)
- **Kinetic Hero (`HeroSection`)**: Pointer-reactive depth parallax and editorial typography (`Barlow Condensed` & `Inter`).
- **Photo-to-Frame Story (`PhotoToFrameSection`)**: Scroll-choreographed 3-stage showcase (raw phone photograph → AI poster layout generation → framed museum deliverable), optimized for both desktop and mobile viewports.
- **3D Dual-Wall Poster Tunnel (`PosterTunnelSection`)**: Scroll-driven 3D corridor where left and right automotive editions advance from the horizon with responsive smartphone spacing.
- **Templates Showcase (`TemplatesShowcaseSection`)** & **Archival Craftsmanship (`CraftsmanshipSection`)**: Scroll-velocity marquee and interactive fine-art print size breakdown.

### 2. 3D Curved Gallery & Filterable Catalog (`/templates`)
- **WebGL Curved Ring Passage (`TemplatesCurvedGallery`)**:
  - Two facing curved gallery walls (36 outer frames and 24 inner frames) rendered with Three.js (`THREE.CylinderGeometry` & curved wall-hugging frame halos/shadows/spotlights).
  - Smooth circular overhead spotlight effect on whichever poster is focused, consistent across both outer and inner curved walls.
  - Scroll/wheel, pointer drag, click-to-focus glide, keyboard arrow navigation, and `Escape` step-back.
  - Persistent `Gallery | List` switcher on desktop and mobile views, plus a bottom-right selection dock (`TemplateSelectionBar`) for choosing up to 3 poster templates for the Studio.
- **Catalog List & Multi-Group Filters (`TemplateGrid`, `TemplateFilterDrawer`)**:
  - Search and multi-group filtering powered by `lib/templateFilters.ts` across brands, models, styles, collections, categories, eras, and price ranges.

### 3. Template Detail Route (`/templates/[slug]`)
- **Seamless Visual Handoff (`PosterTransitionProvider`)**: Cross-route WAAPI poster flyer transition when opening any poster card or 3D gallery print directly onto its `/templates/[slug]` page.
- **Print Sizes & Live Configuration (`TemplateDetailView`)**: Supports all 6 physical fine-art formats (`A4`, `A3`, `12 × 18 inches`, `A2 Gallery`, `A1 Exhibition`, `Panoramic Grand`), wishlist saving, cart drawer integration, and direct launch into `/studio`.

### 4. Bespoke AI Studio (`/studio`)
- Guided flow with reference template selection (`SelectedDesignsList`), vehicle photograph upload (`CarPhotoUpload`), poster configuration (`StudioConfigure`), generation preview state (`StudioGenerating`), and review (`GenaratePosterReview`).

### 5. Commerce & Customer Account
- Global **Search Modal**, slide-over **Cart Drawer**, **Toast Notifications** (`sonner`), and **Sign-In Modal**.
- Full storefront routes: `/pricing`, `/about`, `/faq`, `/contact`, `/terms`, `/checkout`, `/checkout/success`.
- Account portal routes under `/account`: overview (`/account`), `/account/orders` & `/account/orders/[id]`, `/account/generated`, `/account/wishlist`, `/account/addresses`, and `/account/settings`.

---

## Tech Stack

| Layer | Libraries / Versions |
| --- | --- |
| Framework | Next.js `16.4.6` (App Router, Turbopack), React `19.3.0`, TypeScript `^5` |
| Styling | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), dark editorial theme |
| 3D & Motion | Three.js `^0.187.0`, GSAP `^3.15.1` (`@gsap/react`), Framer Motion `^14.14.0`, Lenis `^1.3.30` |
| UI & Icons | `lucide-react`, `sonner` |
| Typography | Google Fonts (`Barlow_Condensed` headings + `Inter` body via `next/font/google`) |

---

## Project Structure

```text
poster-gen/
├── app/
│   ├── about/page.tsx
│   ├── account/              # Profile, orders/[id], wishlist, generated, addresses, settings
│   ├── checkout/             # Checkout & /checkout/success
│   ├── contact/page.tsx
│   ├── faq/page.tsx
│   ├── pricing/page.tsx
│   ├── studio/page.tsx
│   ├── templates/
│   │   ├── page.tsx          # 3D Curved Gallery & Filterable List
│   │   └── [slug]/page.tsx   # Template details & print configurator
│   ├── terms/page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── account/              # Account navigation
│   ├── home/                 # HeroSection, PhotoToFrameSection, Showcase, Craftsmanship
│   ├── layout/               # Navbar, Footer, MobileBottomNav, CartDrawer, SearchModal, SignInModal, AmbientGlow
│   ├── motion/               # PosterTransitionProvider, ScrollReveal, SmoothScroll
│   ├── studio/               # CarPhotoUpload, StudioConfigure, StudioGenerating, Review, ActionBar
│   ├── templates/            # TemplatesCurvedGallery, PosterTunnelSection, TemplateGrid, FilterDrawer, DetailView
│   └── providers.tsx
├── context/                  # CartContext, StudioContext
├── data/                     # templates.ts (29 editions), print-sizes.ts, faqs.ts, orders.ts
├── lib/                      # templateFilters.ts, gsap.ts, auth.tsx, templateSizes.ts, templatePhotos.tsx
├── next.config.ts
└── package.json
```

---

## Getting Started

### Prerequisites
- Node.js 20+ and npm

### Installation & Local Development

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev
```

### Verification & Production Build

```bash
# Run ESLint
npm run lint

# Run TypeScript type check
npx tsc --noEmit

# Build optimized production bundle (48 static/SSG/dynamic routes)
npm run build

# Start production server
npm run start
```

---

## Template Filter Reference

Filter groups configured in `lib/templateFilters.ts`:

| Filter Group | Example Options |
| --- | --- |
| Car Brand | Porsche, BMW, Mercedes-Benz, Ferrari, Lamborghini, Audi, McLaren, Toyota, Nissan, Ford, Koenigsegg, Pagani, Bugatti, Mazda |
| Car Model / Series | 911, GT3 RS, M3, M4, AMG GT, Huracán, Supra, Skyline, 720S, F40, Chiron |
| Poster Style | Minimal, Vintage, Racing, Magazine, Artistic |
| Collection | JDM Legends, Supercars, Classic Icons, Motorsport |
| Car Category | Sports, Supercar, Hypercar, Muscle, Luxury, SUV |
| Model Year | 1990s, 2000s, 2010s, 2020s |
| Price Range | All Prices, `$25–$50`, `$50–$100`, Custom Range (`$25–$150`) |
