---
name: canvas-ui-design
description: Choose and integrate Canvas UI visual effects over live HTML in a React interface. Use when the user asks for Canvas UI, fluid or glass canvas effects, or a purposeful WebGL/WebGPU layer over existing UI.
---

# Canvas UI for this project

Source: https://github.com/DavidHDev/canvas-ui and https://canvasui.dev/

This is a project skill based on the Canvas UI library; the upstream repository does not provide a `SKILL.md`. Inspect the current component documentation and source before integration.

- Keep semantic HTML, input behavior, text selection, links, and focus in the DOM. Canvas UI effects render over live content; the underlying interface must remain usable without the GPU layer.
- Choose the effect for a deliberate purpose. Prefer the WebGL build for broader support; choose WebGPU only when its visual benefit justifies the compatibility and testing cost.
- Install only the selected React component from the official registry or adapt its source according to the current docs. Do not add the whole gallery to the app.
- Test pointer interaction, scrolling, resize, touch, reduced motion, low-power devices, and the no-GPU fallback. Pause or avoid continuous rendering when the effect is offscreen or unnecessary.
- Preserve legibility and contrast over distortion, glass, or fluid effects. Check the upstream license before copying or redistributing source.
