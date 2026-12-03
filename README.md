# Sakshi — Creative Web Developer Portfolio

<div align="center">
  <img src="public/assets/aistudio/opt/footer_bg.webp" alt="Sakshi Portfolio Preview" width="100%" />
</div>

A high-performance, interactive developer portfolio built with **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS v4**. Designed with an asymmetric editorial layout combining WebGL shaders, custom 2D/3D canvas physics, GSAP scroll choreography, and Motion transitions.

---

## Key Features & Sections

- **Hero (`/`):** Full-bleed responsive intro video with single-pass playback, audio toggle controls, word-level reveal typography (`BlurText`), and a WebGL specular navigation CTA (`SpecularButton` using `ogl`).
- **Published Projects & Prototypes (`#projects`):**
  - **Desktop:** Split-pane scroll-synced showcase pairing project cards with live-rotating editorial titles (`TextRotate`).
  - **Mobile:** Sticky progressive card-stacking deck (`CssImageStacking` + `lenis` smooth scrolling) with full project descriptions and live deployment links.
  - **Shipped Live Projects:** *Solo Leveling System*, *Election Explorer*, *Cookbook - Recipe Book & Planner*, and *Floral Spectrum*, alongside prototype concept previews (*Infix*, *Homaker*, *Inspirova*, *Fairy-Topia*).
- **Before / After Engineering Proof (`#proof`):** Continuous straight-track marquee (`ProofArcMarquee`) with a live center-seam visual comparison highlighting UI and architectural refinement over raw AI output.
- **Interactive Skill Wheels (`#skills`):** Dual curved selection wheels (`OptionWheel`) for Soft Skills and Technical Capabilities with mouse-wheel and touch-drag support.
- **3D Glass Assembly Workflow (`#workflow`):** Custom 60fps 2D-projected 3D triangle assembly (`GlassAssembly`) driven by scroll progress and pointer orbit, walking through the four-stage engineering workflow (*Rapid AI Scaffolding*, *Prompt-to-Production Pipeline*, *Defensive Code Review*, *Edge & Real-Time Ready*).
- **Certifications & Credentials (`#education`):** Draggable 3D fan card stack (`CardStack`) showcasing verified industry certifications, linked directly to LinkedIn.
- **Direct Interview Invite (`#contact`):** Interactive hover particle typography (`ParticleText`) paired with a direct interview scheduling modal supporting desktop `mailto:`, mobile Gmail compose fallback, and one-click email copy.

---

## Tech Stack

<p align="left">
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/GSAP-88CE02?style=for-the-badge&logo=greensock&logoColor=black" alt="GSAP" />
  <img src="https://img.shields.io/badge/Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white" alt="Motion" />
  <img src="https://img.shields.io/badge/Lenis_Scroll-111111?style=for-the-badge&logo=javascript&logoColor=white" alt="Lenis Smooth Scroll" />
  <img src="https://img.shields.io/badge/WebGL_%2F_OGL-990000?style=for-the-badge&logo=webgl&logoColor=white" alt="WebGL / OGL" />
  <img src="https://img.shields.io/badge/HTML5_Canvas-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5 Canvas" />
  <img src="https://img.shields.io/badge/Lucide_Icons-F56565?style=for-the-badge&logo=lucide&logoColor=white" alt="Lucide Icons" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
</p>

---

## Project Structure

```text
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── assets/                  # Optimized media, certificates, and project previews
└── src/
    ├── App.tsx                  # Main application layout and section orchestration
    ├── index.css                # Tailwind v4 theme variables and custom utilities
    └── components/
        ├── BlurText.tsx
        ├── BubbleMenu.tsx       # Responsive mobile bubble navigation
        ├── FlowerClusterPopup.tsx
        ├── GlassAssembly.tsx    # Scroll-driven 3D canvas glass pyramid assembly
        ├── GradualBlur.tsx
        ├── OptionWheel.tsx      # Interactive curved skill selector wheel
        ├── ParticleText.tsx     # Canvas particle typography
        ├── ProofArcMarquee.tsx  # Continuous straight marquee with center wipe reveal
        ├── PublishedProjectsShowcase.tsx
        ├── SpecularButton.tsx   # WebGL shader CTA button
        ├── SwarmCursor.tsx      # Desktop particle cursor overlay
        ├── TrueFocus.tsx
        └── ui/
            ├── card-stack.tsx
            ├── css-image-stacking.tsx
            └── text-rotate.tsx
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (recommended 20+ LTS)
- **npm** (or compatible package manager such as `bun` / `pnpm`)

### Installation

```bash
git clone <your-repository-url>
cd <repository-folder>
npm install
```

### Development

Start the local Vite development server on port `3000`:

```bash
npm run dev
```

### Type Checking & Production Build

Run TypeScript static checks and build the optimized production bundle to `dist/`:

```bash
npm run lint
npm run build
```

Preview the production bundle locally:

```bash
npm run preview
```

---

## Environment Variables

See `.env.example` for optional environment configuration when extending or customizing builds. No secrets are required to run the portfolio frontend locally.

---

## Contact

- **Author:** Sakshi (Full-Stack Developer)
- **Email:** `sakshiijangid@gmail.com`
- **LinkedIn:** [Sakshi on LinkedIn](https://www.linkedin.com/in/sakshi-8b17732b4)

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
