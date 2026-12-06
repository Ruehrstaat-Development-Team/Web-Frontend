# Design System Document: The Tactical Void

## 1. Overview & Creative North Star
The Creative North Star for this design system is **"The Tactical Void."** 

This is not a traditional consumer interface; it is a high-precision digital instrument. By stripping away the "visual noise" of saturated backgrounds and rounded corners, we evoke the feeling of a Deep Space HUD (Heads-Up Display). The aesthetic is rooted in **Industrial Brutalism**—intentional, cold, and hyper-functional. 

We break the "template" look through a strict adherence to 0px radii and a reliance on light-source logic. Instead of standard grids, we use expansive negative space contrasted against dense clusters of technical data. The goal is to make the user feel like an operator commanding a vessel through the silence of a vacuum.

## 2. Colors & Surface Logic
The palette is anchored in a lightless neutral slate (`#0c0e12`), allowing our primary accent (`#7a26d9`) to function as a high-visibility signal.

### The "No-Line" Rule
Standard 1px borders are strictly prohibited for sectioning. They create visual clutter that breaks the immersive "tactical" feel. Boundaries must be established through:
- **Tonal Shifts:** Transitioning from `surface` to `surface-container-low`.
- **Negative Space:** Using the Spacing Scale (specifically 12, 16, and 24) to create mental groupings.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers within a cockpit. 
- **Base Layer:** `surface` (#0c0e12) for the deep background.
- **Mid-Tier:** `surface-container` (#161a21) for primary content areas.
- **Top-Tier:** `surface-container-highest` (#202631) for active widgets or temporary overlays.
This "nesting" creates depth through luminance rather than lines.

### The "Glass & Gradient" Rule
To prevent the UI from feeling "flat" or "cheap," use glassmorphism for floating modules. Apply `surface-container` at 70% opacity with a heavy `backdrop-blur` (20px+). 
**Signature Texture:** Apply a subtle radial gradient on large Hero areas, transitioning from `primary_container` (#6200bc) at 5% opacity to `background` (#0c0e12) to simulate a distant nebular glow.

## 3. Typography
This system utilizes a dual-font approach to balance technical character with readability.

- **Display & Headlines (Space Grotesk):** This is our "mechanical" voice. The geometric apertures of Space Grotesk feel engineered. Use `display-lg` and `headline-md` for high-impact, low-word-count areas. 
- **Body & Titles (Inter):** Inter provides the necessary neutrality for complex data. Its high x-height ensures that "tactical" information remains legible even at `body-sm` (0.75rem).

**Editorial Hint:** Use `label-sm` (Space Grotesk) in ALL CAPS with 0.1rem letter-spacing for metadata and HUD labels to reinforce the industrial aesthetic.

## 4. Elevation & Depth
In "The Tactical Void," depth is a function of light, not physics.

- **The Layering Principle:** Stacking is the primary tool for hierarchy. A `surface-container-lowest` card placed atop a `surface-container` section creates a recessed, "machined" look.
- **Ambient Shadows:** Shadows should be used sparingly, primarily for floating modals. Use the `on_surface` color at 4% opacity with a massive blur (40px-60px). It should feel like a soft occlusion of light, not a "drop shadow."
- **The "Ghost Border" Fallback:** For interactive containment (e.g., input fields), use the `outline-variant` token at 15% opacity. This "Ghost Border" should feel like a laser-etched guide rather than a structural wall.

## 5. Components

### Buttons
- **Primary:** Filled `on_primary_fixed_variant` (#7a26d9). **Hard 0px corners.** Hover state should include a 10px outer glow (box-shadow) using the primary color at 30% opacity.
- **Tertiary:** No background. `label-md` typography. On hover, a 1px "Ghost Border" appears.

### HUD Data Chips
- Use `surface-variant` backgrounds with `on_surface_variant` text. These should look like readouts on a monitor. No rounded corners.

### Tactical Inputs
- Minimalist design. Use a `surface-container-high` background with a 1px "Ghost Border" only on the bottom edge. When focused, the bottom border transitions to the primary purple.

### Cards & Lists
- **No Dividers.** Use `surface-container-low` for the card body and `surface-container` for the header. Separate list items with a `2.5` (0.5rem) spacing gap rather than a line.

### Additional Component: "The Status Beacon"
- A small 4px x 4px square using the `primary` or `error` token, placed next to headlines to indicate system status. It should have a soft "pulse" animation.

## 6. Do's and Don'ts

### Do:
- **Do** embrace extreme asymmetry. Large headlines offset to the left with data clusters on the right create a custom, high-end editorial feel.
- **Do** use the Spacing Scale religiously. Consistent gaps of `16` (3.5rem) between major sections are what give this system its "premium air."
- **Do** use `on_surface_variant` for secondary text to maintain a high-contrast but sophisticated hierarchy.

### Don't:
- **Don't** use border-radius. Ever. Even 2px will break the "Deep Space Tactical" immersion.
- **Don't** use pure white (#ffffff). Always use `on_background` (#e0e5f5) to maintain the muted, atmospheric tone.
- **Don't** use standard icons. Use thin-stroke (1px or 1.5px) technical icons that match the "industrial" aesthetic.