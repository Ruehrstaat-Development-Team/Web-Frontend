# Design System Specification: Tactical HUD & Industrial Excellence

## 1. Overview & Creative North Star: "The Tactical Navigator"
This design system moves away from the generic "flat web" look, embracing a high-fidelity, diegetic interface inspired by aerospace telemetry and deep-space industrialism. The Creative North Star is **"The Tactical Navigator."** 

Unlike standard consumer apps that prioritize "softness," this system celebrates the precision of hardware. We break the template through **Intentional Asymmetry**—utilizing angular corner cuts and offset typography to mimic a heads-up display (HUD). The experience should feel like operating a sophisticated piece of machinery: authoritative, high-density, and mission-critical.

---

## 2. Colors & Surface Philosophy
The palette is rooted in the void of deep space, punctuated by high-energy amber and cool shield-tech blues.

### Color Tokens
- **Primary:** `#9551ed`. Use for critical actions and navigational highlights.
- **Secondary:** `#9b5cbf`. Reserved for telemetry, data visualization, and "safe" information.
- **Background & Surfaces:** `neutral_color_hex: #886d96`.

### The "No-Line" Rule
Traditional 1px borders are strictly prohibited for structural sectioning. Information architecture must be defined through:
- **Tonal Shifts:** Place a `surface_container_low` panel against the `surface` background.
- **Negative Space:** Use the Spacing Scale (specifically `2` as indicated by the system's `spacing` value) to create clear cognitive breaks.
- **Light as Structure:** Use a subtle `primary` glow or a `surface_bright` top-edge highlight to define a container's presence rather than a full box.

### The Glass & Gradient Rule
To achieve a "Holographic" feel, floating modules must utilize Glassmorphism.
- **Backdrop:** Use `surface_container` at 60% opacity with a `20px` backdrop-blur.
- **Gradients:** CTAs should never be flat. Use a linear gradient from `primary` to `primary_container` at a 135-degree angle to simulate light hitting a glass display.

---

## 3. Typography: Technical Precision
We utilize a high-contrast scale where display text is aggressive and technical, while body text remains hyper-legible for data-heavy environments.

- **Display & Headlines (Space Grotesk):** These are your "Readouts." Use `display-lg` and `headline-md` in uppercase for section titles to evoke an authoritative, military-grade feel.
- **Body & Titles (Inter):** For complex technical data, Inter provides the necessary neutral balance. Use `body-md` for standard descriptions.
- **Labels (Space Grotesk Monospace):** All metadata, timestamps, and coordinates must use `label-sm`. This conveys the "machine-processed" brand personality.

---

## 4. Elevation & Depth: Tonal Layering
In a dark, industrial UI, shadows are often invisible. We instead use **Tonal Layering** and **Luminescence** to communicate hierarchy.

- **The Layering Principle:** 
    1. Base Level: `neutral_color_hex` (#886d96)
    2. Content Areas: `surface_container_low` (#1a1c20)
    3. Interactive Cards: `surface_container_high` (#282a2e)
- **Ambient Shadows:** For floating modals, use a large `40px` blur shadow using a 5% opacity version of `surface_tint`. This creates a subtle "glow" rather than a dark pit.
- **The "Ghost Border":** If a separator is required for high-density data, use `outline_variant` at 15% opacity. It should feel like a faint scanline, not a structural wall.
- **Angular Cutouts:** This system uses a `0px` border-radius. To create interest, use CSS `clip-path` to "dog-ear" or chamfer the corners (4px to 8px cuts) on the top-right and bottom-left of primary containers.

---

## 5. Components

### Buttons & CTAs
- **Primary:** Background: `primary_container`. Text: `on_primary_container` (Heavyweight). Shape: Angular/Square. 
- **Secondary:** Transparent background, `primary` ghost-border (20% opacity), with a `primary` glow on hover.
- **Tertiary:** Text-only, uppercase `label-md` with a leading `[ ]` bracket character to mimic a UI prompt.

### Input Fields
- **Styling:** Underline-only or 2-sided "L-shaped" borders using `outline`. 
- **States:** Active inputs should trigger a subtle `surface_variant` background pulse and a `secondary` (`#9b5cbf`) cursor.

### Cards & Data Lists
- **Rule:** Forbid divider lines.
- **Implementation:** Use `surface_container_low` for the card body and a `surface_container_highest` header bar. High-priority cards get a 2px `primary` left-accent "power-rail."

### Tactical Chips
- **Action Chips:** Small, high-contrast blocks with `label-sm` text. Use `secondary` for informational status (e.g., "SHIELDS: NOMINAL").

### Additional Component: "The Status Bar"
A persistent thin horizontal element at the top/bottom of containers using a `0.5` spacing height, filled with a repeating scanline pattern or a `primary` to `transparent` gradient to indicate "active power" to that module.

---

## 6. Do's and Don'ts

### Do
- **Use "Monospace" for numbers:** All numerical data should feel like a live readout.
- **Embrace Asymmetry:** If a panel is on the right, give it a unique angular cut that mirrors its position.
- **Use Scanline Textures:** Apply a faint, repeating linear-gradient overlay (2px height, 3% opacity) to large background areas to simulate a CRT/Holographic lens.

### Don't
- **Don't use Rounded Corners:** Ever. This system is industrial; `0px` radius is the law.
- **Don't use Pure White:** Use `on_surface` (#e2e2e8) for text. Pure white (#FFFFFF) is too harsh and breaks the immersion of a dark cockpit environment.
- **Don't use Center-Alignment for Body Text:** Keep it tactical—left-aligned or occasionally right-aligned for telemetry data. Center-alignment feels too "marketing-lite."
- **Don't Overuse the Glow:** If everything glows, nothing is important. Reserve the `primary` glow for active states and critical warnings.