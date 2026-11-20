# تَدَبُّر | TADABBUR
## Design System & Visual Identity Specification

**Document Version**: 1.0.0  
**Phase**: Phase 3 — Premium Conversational Chatbot UI & Complete PWA  
**Design Philosophy**: Serene, Reverent, Authoritative & Accessible Islamic Minimalism  

---

### 1. Brand Identity & Design Ethos

Tadabbur (تَدَبُّر) is built to facilitate contemplation and deep study of the Holy Quran. The visual identity rejects cluttered traditional Islamic software aesthetics in favor of a **modern, dignified, digital-craftsmanship standard**:

- **Reverence for Scripture**: The canonical Quranic verse is always the focal point of the viewport. Visual hierarchy elevates scripture above interface controls.
- **Serenity & Calm**: The color palette draws from classical Islamic heritage—deep forest emeralds, soft parchment ivories, and restrained champagne gold—creating an atmosphere of tranquility during study and contemplation.
- **Transparency of Intelligence**: The interface communicates clearly that it is a deterministic conversational companion. It avoids synthetic, exaggerated "AI hype" styling, favoring crisp typographic clarity and scholarly authenticity.

---

### 2. Color System & Design Tokens

Tadabbur features a semantic design token architecture with automatic and manual Light/Dark theme switching:

#### 2.1 Color Palette Table

| Token Name | Light Theme Value | Dark Theme Value | Semantic Role |
| :--- | :--- | :--- | :--- |
| `--color-primary` | `#0f3d3e` (Deep Emerald) | `#34d399` (Soft Mint Emerald) | Primary brand identity, active states |
| `--color-primary-dark` | `#0a292a` (Forest Night) | `#059669` (Vibrant Emerald) | Primary hover, headers |
| `--color-primary-surface`| `#e6f0ef` (Subtle Mint Wash) | `#0d2726` (Deep Emerald Surface) | Assistant message bubbles, active badges |
| `--color-accent` | `#c59b27` (Champagne Gold) | `#e5c158` (Radiant Gold) | Surah badges, ayah markers, bookmark icons |
| `--color-accent-subtle` | `#fcf7e8` (Gold Wash) | `#2b2413` (Dark Gold Surface) | Verse number circular badges, highlights |
| `--color-bg-app` | `#fbf9f4` (Warm Parchment Ivory) | `#071515` (Midnight Emerald Void) | App shell background |
| `--color-bg-surface` | `#ffffff` (Crisp White) | `#0f2222` (Dark Slate Surface) | Chat cards, sidebars, modals |
| `--color-bg-secondary`| `#f4efe6` (Soft Cream) | `#162c2c` (Elevated Dark Surface) | Input fields, secondary cards, chips |
| `--color-text-primary`| `#1b2a2a` (Deep Slate Carbon) | `#f1f5f9` (Parchment White) | Main reading text, user queries |
| `--color-text-secondary`| `#5a6f6f` (Warm Slate Gray) | `#94a3b8` (Muted Steel Gray) | Metadata, timestamps, helper labels |
| `--color-text-quran` | `#0f3d3e` (Emerald Scripture) | `#f8fafc` (Luminous White) | Canonical Uthmani Quran text |
| `--color-border` | `#e5dfd3` (Parchment Border) | `#1e3838` (Deep Slate Border) | Dividers, card strokes, borders |
| `--color-border-subtle`| `#eeeae1` | `#162e2e` | Subtle message bubble strokes |
| `--color-error` | `#dc2626` (Crimson) | `#f87171` (Rose Crimson) | Boundary errors, invalid queries |
| `--color-warning` | `#b45309` (Amber) | `#fbbf24` (Warm Amber) | Quarantined Tafsir status banners |

---

### 3. Typography Scale & Hierarchy

#### 3.1 Font Families
1. **Quranic Scripture (`--font-quran`)**:
   - Priority stack: `'Amiri Quran', 'Amiri', 'Traditional Arabic', 'Scheherazade New', serif`
   - Purpose: Renders verbatim Tanzil Uthmani verses with complete diacritics, dagger alefs, and pause marks.
   - Text Direction: Strictly `rtl`.
2. **Arabic Interface Text (`--font-arabic`)**:
   - Priority stack: `'Cairo', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
   - Purpose: Renders conversational bubbles, headings, navigation, and user input.
3. **English Interface Text (`--font-sans`)**:
   - Priority stack: `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
   - Purpose: English localization and LTR viewport rendering.

#### 3.2 Font Scale & Sizing Tokens
- **Quran Font Sizing Options (User Configurable)**:
  - `--quran-size-normal`: `1.5rem` (24px) • Line height: `2.6`
  - `--quran-size-large`: `1.85rem` (29.6px) • Line height: `2.8`
  - `--quran-size-xlarge`: `2.25rem` (36px) • Line height: `3.0`
- **UI Typography Scale**:
  - `Display / Brand`: `2.25rem` (36px) • Bold (`700`)
  - `Heading 1`: `1.5rem` (24px) • Bold (`700`)
  - `Heading 2`: `1.25rem` (20px) • Semi-bold (`600`)
  - `Body Regular`: `1rem` (16px) • Regular (`400`)
  - `Body Small / Metadata`: `0.85rem` (13.6px) • Regular (`400`)
  - `Caption / Badges`: `0.75rem` (12px) • Medium (`500`)

---

### 4. Spacing, Elevation & Geometric Accents

#### 4.1 Spacing Scale
- `2xs`: `0.25rem` (4px)
- `xs`: `0.5rem` (8px)
- `sm`: `0.75rem` (12px)
- `md`: `1rem` (16px)
- `lg`: `1.5rem` (24px)
- `xl`: `2rem` (32px)
- `2xl`: `3rem` (48px)

#### 4.2 Elevation & Shadows
- `--shadow-sm`: `0 1px 2px 0 rgb(0 0 0 / 0.05)`
- `--shadow-md`: `0 4px 6px -1px rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.05)`
- `--shadow-lg`: `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.05)`
- `--shadow-glow`: `0 0 15px 2px rgba(212, 175, 55, 0.2)` (Subtle gold glow on active Ayah markers)

#### 4.3 Islamic Geometric Accents
- **Eight-Point Star (Khatim / Rub-el-Hizb Motif)**: Used as the official Tadabbur emblem and verse number container.
- **Subtle Arabesque Background Texture**: Ultra-low opacity (2–3% in light mode, 4% in dark mode) SVG vector pattern layered over the chat canvas to establish heritage and identity without interfering with contrast.

---

### 5. Conversational UI Component Architecture

```mermaid
flowchart TD
    AppShell["AppShell (Responsive Layout & Navigation)"]
    --> Sidebar["Sidebar (Desktop Drawer / Mobile Drawer)"]
    AppShell --> MainArea["MainArea (Chat / Quran Browser / Settings)"]

    MainArea --> ChatHeader["ChatHeader (Assistant Identity & Quick Controls)"]
    MainArea --> ChatStream["ChatStream (Virtual Message List)"]
    MainArea --> ChatComposer["ChatComposer (Fixed Responsive Input)"]

    ChatStream --> WelcomeScreen["WelcomeScreen (Hero, Suggestions, Source Statement)"]
    ChatStream --> UserMessageBubble["UserMessageBubble (User Phrasing)"]
    ChatStream --> AssistantMessageBubble["AssistantMessageBubble (Deterministic Response)"]

    AssistantMessageBubble --> QuranVerseCard["QuranVerseCard (Uthmani Scripture, Copy, Favorite)"]
    AssistantMessageBubble --> TafsirQuarantineCard["TafsirQuarantineCard (Status & Attribution)"]
```

---

### 6. Accessibility & Inclusivity Guidelines (WCAG 2.1 AA)

1. **Contrast Ratio**: All text and icon elements guarantee a minimum contrast ratio of `4.5:1` against their immediate surface, with Quranic scripture exceeding `7:1`.
2. **Focus Indicators**: Every interactive control (button, input, tab, suggestion chip) displays a visible `2px solid var(--color-accent)` focus ring with `2px` offset.
3. **Screen Readers & ARIA**:
   - Chat stream possesses `role="log"` and `aria-live="polite"`.
   - Quran verses use semantic HTML with descriptive ARIA labels (`aria-label="سورة البقرة، الآية 255"`).
   - Dynamic toasts announce actions (`role="status"`).
4. **Motion Sensitivity**: Media query `@media (prefers-reduced-motion: reduce)` disables non-essential animations, transitioning instantly with `opacity: 1`.
