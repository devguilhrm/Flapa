---
name: react-bits-design
description: Select and adapt React Bits animated components, text effects, and backgrounds for React interfaces. Use when the user asks for React Bits or when a React UI needs a specific interactive visual from that library.
---

# React Bits for this project

Source: https://github.com/DavidHDev/react-bits and https://reactbits.dev/

This is a project skill based on the React Bits library; the upstream repository does not provide a `SKILL.md`. Inspect the current component documentation and source before using a recipe.

- Pick a component for a concrete role such as navigation feedback, text emphasis, a loading state, or a background. Match its visual weight to the FLAPA inspection workflow.
- Prefer the TypeScript/CSS variant for this React/Vite project unless the existing component already uses Tailwind. Import only the chosen component and its required dependencies; React Bits supports its registry, jsrepo, and manual copying.
- Keep form controls, labels, links, focus order, and readable text as actual HTML. Check keyboard use and `prefers-reduced-motion`; provide a static state when movement is reduced.
- Measure bundle cost and rendering behavior for canvas, WebGL, or continuous effects. Use them only where they improve comprehension or a deliberate visual moment.
- Follow the project's existing animation stack unless the selected component genuinely requires another package. Review the component's license and source attribution when copying code.
