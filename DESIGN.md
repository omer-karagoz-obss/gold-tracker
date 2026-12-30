# Kenz — Design System

## Direction & Use Scene
Kenz is a Turkish personal wealth tracker for gold, silver, and FX holdings used daily as an installed iOS web app in both daylight and evening lighting. It trades the generic blue-to-teal crypto gradient look for a restrained, tactile **warm alabaster / obsidian + antique bullion gold** palette inspired by physical treasury ledgers and Apple's fluid interface craft.

## Tokens (`src/index.css`)
- **Canvas:** `#F5F4F0` (light) / `#0A0A0C` (dark)
- **Surface:** `#FFFFFF` (light) / `#16161A` (dark), hairline border `rgba(20,20,22,0.08)` / `rgba(255,255,255,0.085)`
- **Bullion Accent:** `#A16F07` (light) / `#E2B857` (dark)
- **Semantic P/L:** Gain `#15803D` / `#34D399`, Loss `#C8232C` / `#F87171`
- **Treasury Hero Surface:** matte obsidian gradient `#151518 → #201D17` with `#E7BF62` action accent

## Typography
- System SF Pro / `-apple-system` stack for native iOS optical sizing and tracking tables
- Tight negative tracking on large values (`-0.03em` balance, `-0.025em` page titles)
- `font-variant-numeric: tabular-nums` enforced on all prices, quantities, dates, and percentages
- Minimum `16px` on all inputs to prevent iOS Safari auto-zoom (pinch zoom preserved!)

## Motion & Interaction
- **Easing tokens:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`
- **Pointer-down press feedback:** `.pressable` (`scale(0.97)`) and `.pressable-sm` (`scale(0.94)`) in `120–140ms`
- **Bottom sheets (`BottomSheet.tsx`):** 1:1 Pointer Events drag with velocity handoff, exponential-decay momentum projection (`d = 0.992`), top rubber-banding, and `overscroll-behavior: contain`
- **Swipe rows (`SwipeableRow.tsx`):** `touch-action: pan-y` with 8px directional hysteresis, momentum snap, and reveal actions (`Düzenle`, `Sat`, `Sil`), paired with desktop hover quick buttons
- **Shared-element pills:** Framer Motion `layoutId` on floating bottom nav and segmented controls
- **Reduced motion / transparency / contrast:** Full media-query fallbacks + `<MotionConfig reducedMotion="user">`

## Mobile-Native Baseline
- `viewport-fit=cover, interactive-widget=resizes-content` (no `user-scalable=no` / `maximum-scale=1`)
- `100dvh` app shell, `env(safe-area-inset-*)` on headers, floating nav, and sheet footers
- `-webkit-tap-highlight-color: transparent`, `overscroll-behavior: none` on root
- `user-select: none` scoped only to interactive controls (values and dates stay selectable)
- All `:hover` rules gated inside `@media (hover: hover) and (pointer: fine)`
- Dual `theme-color` meta tags synchronized live with `Sistem / Açık / Koyu` theme switcher
