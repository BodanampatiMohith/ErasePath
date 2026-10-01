---
name: Dark Canvas Infrastructure
colors:
  surface: '#121314'
  surface-dim: '#121314'
  surface-bright: '#38393a'
  surface-container-lowest: '#0d0e0f'
  surface-container-low: '#1b1c1d'
  surface-container: '#1f2021'
  surface-container-high: '#292a2b'
  surface-container-highest: '#343536'
  on-surface: '#e3e2e3'
  on-surface-variant: '#c7c4d7'
  inverse-surface: '#e3e2e3'
  inverse-on-surface: '#303031'
  outline: '#908fa0'
  outline-variant: '#464554'
  surface-tint: '#c0c1ff'
  primary: '#c0c1ff'
  on-primary: '#1000a9'
  primary-container: '#8083ff'
  on-primary-container: '#0d0096'
  inverse-primary: '#494bd6'
  secondary: '#c3c0ff'
  on-secondary: '#1d00a5'
  secondary-container: '#3626ce'
  on-secondary-container: '#b3b1ff'
  tertiary: '#ffb783'
  on-tertiary: '#4f2500'
  tertiary-container: '#d97721'
  on-tertiary-container: '#452000'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e1e0ff'
  primary-fixed-dim: '#c0c1ff'
  on-primary-fixed: '#07006c'
  on-primary-fixed-variant: '#2f2ebe'
  secondary-fixed: '#e2dfff'
  secondary-fixed-dim: '#c3c0ff'
  on-secondary-fixed: '#0f0069'
  on-secondary-fixed-variant: '#3323cc'
  tertiary-fixed: '#ffdcc5'
  tertiary-fixed-dim: '#ffb783'
  on-tertiary-fixed: '#301400'
  on-tertiary-fixed-variant: '#703700'
  background: '#121314'
  on-background: '#e3e2e3'
  surface-variant: '#343536'
typography:
  headline-xl:
    fontFamily: Geist
    fontSize: 2rem
    fontWeight: '600'
    lineHeight: 2.5rem
    letterSpacing: -0.025em
  headline-xl-mobile:
    fontFamily: Geist
    fontSize: 1.5rem
    fontWeight: '600'
    lineHeight: 2rem
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Geist
    fontSize: 1.5rem
    fontWeight: '600'
    lineHeight: 2rem
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Geist
    fontSize: 1.25rem
    fontWeight: '600'
    lineHeight: 1.75rem
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Geist
    fontSize: 1.125rem
    fontWeight: '500'
    lineHeight: 1.5rem
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Geist
    fontSize: 0.875rem
    fontWeight: '600'
    lineHeight: 1.25rem
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Geist
    fontSize: 0.9375rem
    fontWeight: '400'
    lineHeight: 1.5rem
    letterSpacing: -0.005em
  body-md:
    fontFamily: Geist
    fontSize: 0.8125rem
    fontWeight: '400'
    lineHeight: 1.375rem
    letterSpacing: 0em
  body-sm:
    fontFamily: Geist
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1.125rem
    letterSpacing: 0em
  label-md:
    fontFamily: JetBrains Mono
    fontSize: 0.8125rem
    fontWeight: '500'
    lineHeight: 1.125rem
    letterSpacing: -0.01em
  label-sm:
    fontFamily: JetBrains Mono
    fontSize: 0.6875rem
    fontWeight: '500'
    lineHeight: 1rem
    letterSpacing: 0.02em
  code-inline:
    fontFamily: JetBrains Mono
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1rem
    letterSpacing: 0em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 0.75rem
  gutter-mobile: 0.5rem
  margin: 1rem
  margin-mobile: 0.75rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

This design system embodies the ethos of precision engineering, deep-work focus, and quiet architectural power. Designed for cloud architects, systems engineers, and technical infrastructure operators, the visual aesthetic prioritizes data density, optical calm, and low eye fatigue during extended editing sessions.

Drawing from modern technical workbenches and node-based graph editors, the system balances hyper-minimalism with tactile mechanical feedback. Interfaces feel like physical instrument panels forged from dark slate, glass, and hairline titanium edges. The tone is utilitarian, restrained, and unmistakably premium—eliminating decorative fluff in favor of structural clarity, distinct geometric silhouettes, and focused micro-interactions.

## Colors

The palette is engineered around subtle chromatic contrast across layered charcoal and graphite shades, avoiding pure blacks to prevent harsh edge clipping and halation on OLED panels.

### Structural Neutrals
- **Base Canvas (`#202122`)**: The infinite editor background, host to graph nodes and the dotted grid matrix.
- **Root Background (`#18191A`)**: Application frame, titlebars, and structural screen shell.
- **Surface Panel (`#242526`)**: Floating tool palettes, inspectors, and docking sidebars.
- **Elevated Surface (`#292A2B`)**: Contextual menus, popovers, hovering states, and active cards.
- **Hairline Border (`#3A3B3D`)**: Structural separation and panel outlines. Under hover or focus, shifts dynamically to `#4F5053`.

### Text & Foreground
- **Primary Text (`#F5F5F5`)**: High-contrast labels, active nodes, headers, and values.
- **Secondary Text (`#B7B7B7`)**: Standard body, inactive properties, labels, and secondary metadata.
- **Muted Text (`#777777`)**: Disabled indicators, shortcut keys, structural guides, and empty-state hints.

### Accents & Status
- **Primary Accent (`#6366F1`) & Active Accent (`#4F46E5`)**: Used surgically for selected nodes, active toggles, primary CTA strokes, and connection wires. Never used in large saturated fills.
- **Success (`#10B981`)**: Validated infrastructure, healthy services, active deploy hooks.
- **Warning (`#F59E0B`)**: Configuration drift, unapplied revisions, threshold warnings.
- **Danger (`#EF4444`)**: Deletion prompts, structural breaking changes, runtime errors.

## Typography

The typographic hierarchy uses `Geist` for layout text and controls, coupled with `JetBrains Mono` for metadata, identifiers, hex codes, commit hashes, and node properties. 

- **Tight Density**: Line heights are constrained between 1.25 and 1.5 to support high vertical data throughput in toolbars, property drawers, and node headers.
- **Monospace Integration**: All numeric data, counters, network addresses, and node telemetry use `JetBrains Mono` with tabular numerals enabled to maintain vertical alignment in lists and parameter grids.
- **Optical Tracking**: Headings feature tight, negative letter tracking (`-0.025em`) for modern digital density, while micro-labels use slight positive letter tracking (`0.02em`) to ensure legibility at 11px and below.

## Layout & Spacing

The architecture operates on an engineering workbench layout consisting of a fixed outer chrome, docking panels, floating inspector palettes, and an infinite canvas core.

### Spatial Rhythm
- Built on a base 4px sub-grid, with primary structural rhythm aligned to 8px and 12px steps.
- Internal component padding is compact: inputs and list rows use 6px–8px vertical padding to preserve vertical space on standard laptop displays.

### Canvas Grid Model
- **Infinite Editor Canvas**: Configured with a background matrix of 1px dots spaced at 20px increments in `#2E2F31`.
- **Docking Workbenches**: Fixed width columns (left hierarchy tree at 240px–280px, right contextual inspector at 320px).
- **Responsive Adaptations**:
  - **Desktop (>= 1280px)**: Multi-panel layout with fixed canvas viewport, left tree view, right inspector, and floating bottom terminal drawer.
  - **Tablet (768px - 1279px)**: Collapsible side panels that switch to floating overlays with backdrop blurs.
  - **Mobile (< 768px)**: Canvas switches to read-only or pan-first mode. Inspections and commands slide in as full-width bottom sheets.

## Elevation & Depth

Depth in this dark environment is established primarily through hairline borders, surface tonal stepping, and soft diffused shadows rather than heavy drop shadows.

### Elevation Hierarchy
1. **Canvas Layer (Base)**: `#202122` background with 20px dotted canvas grid.
2. **Docked Toolbars & Rails**: `#18191A` flat surface, bordered with `1px solid #3A3B3D`.
3. **Floating Nodes & Palettes**: `#242526` surface, `1px solid #3A3B3D`, with `backdrop-filter: blur(12px)`. Casts an ambient shadow: `0 8px 24px -4px rgba(0, 0, 0, 0.45)`.
4. **Context Menus, Flyouts & Modals**: `#292A2B` elevated surface, `1px solid #4F5053`, shadow: `0 16px 36px -6px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.04) inset`.

### Edge Lighting
All floating panels feature a top hairline highlight (`box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.06)`) simulating a faint downward light source on anodized metal.

## Shapes

The system relies on medium corner curvature (`roundedness: 2`, matching 8px–12px) to balance technical precision with modern polish.

- **Floating Panels & Canvas Nodes**: 12px corner radius (`rounded-lg`), delivering a distinct card-like silhouette that separates cleanly from the infinite canvas background.
- **Inputs, Buttons, & Dropdowns**: 6px corner radius (`rounded-md`), providing compact, geometric targets.
- **Badges, Tags, & Status Pills**: 4px corner radius (`rounded-sm`) for compact code chips, or fully circular pills for status pings.
- **Node Connection Ports**: Exact circles (50% radius) embedded directly into node perimeter borders.

## Components

### Buttons
- **Primary**: Background `#6366F1`, hover `#4F46E5`, active `#4338CA`. Text `#F5F5F5`, font weight 500. Subtle inset top highlight `rgba(255, 255, 255, 0.15)`.
- **Secondary / Ghost**: Background `#242526`, border `1px solid #3A3B3D`, text `#F5F5F5`. Hover: background `#292A2B`, border `#4F5053`.
- **Destructive**: Background `rgba(239, 68, 68, 0.12)`, border `1px solid rgba(239, 68, 68, 0.3)`, text `#EF4444`. Hover: background `rgba(239, 68, 68, 0.2)`.

### Input Fields & Controls
- **Text Inputs**: Height 32px (compact) or 36px (standard). Background `#18191A`, border `1px solid #3A3B3D`, text `#F5F5F5`, typography `body-md`. Focus: border `#6366F1`, ring `0 0 0 1px #6366F1`.
- **Monospace Data Inputs**: Background `#18191A`, text `JetBrains Mono` 12px, border `1px solid #3A3B3D`.

### Checkboxes & Radios
- Size 14x14px. Background `#18191A`, border `1px solid #3A3B3D`. 
- Checked state: background `#6366F1`, border `#6366F1`, icon `#FFFFFF`.
- Radio retains rounded circle profile with 4px inner dot on active selection.

### Canvas Nodes
- Container: Background `#242526`, border `1px solid #3A3B3D`, border radius 12px.
- Node Header: 36px height, bottom border `1px solid #3A3B3D`, background `#202122` with integrated status dot and node title in `headline-sm`.
- Node Body: Spacing `space-md`, property rows in tabular key-value formatting (`JetBrains Mono` 11px).
- Selection State: Border shifts to `#6366F1` with an outer glow: `0 0 0 2px rgba(99, 102, 241, 0.25)`.

### Chips & Status Badges
- Background `#292A2B`, border `1px solid #3A3B3D`, padding `2px 8px`, font `label-sm`.
- Status indicators feature an active 6px glowing dot paired with descriptive text (e.g., `healthy`, `syncing`, `degraded`).

### Context Menus & Popovers
- Background `#292A2B`, backdrop-filter `blur(16px)`, border `1px solid #4F5053`, border radius 8px, padding `4px`.
- Menu items: 28px height, rounded 4px, font `body-md`. Hover: background `#3A3B3D`, text `#F5F5F5`. Monospaced keyboard shortcut badges aligned to the right margin in `#777777`.