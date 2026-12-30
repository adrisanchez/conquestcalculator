<!-- Sync Impact Report
- Version change: 1.0.0
- Modified principles:
  - PRINCIPLE_1_NAME -> Component-Driven Architecture
  - PRINCIPLE_2_NAME -> State Management
  - PRINCIPLE_3_NAME -> Responsive & Premium Aesthetics
  - PRINCIPLE_4_NAME -> Testing Requirements
  - PRINCIPLE_5_NAME -> Code Quality & Consistency
- Added sections: Minimum Technology Stack, Development Workflow
- Removed sections: None
- Templates requiring updates: ✅ None (Initial Setup)
-->
# Conquest Calculator Constitution

## Core Principles

### I. Component-Driven Architecture
The application MUST be built using a strict component-driven architecture. Components MUST be focused, reusable, and maintainable. Large components MUST be broken down into smaller, independently testable sub-components. Separation of concerns between UI logic and business logic is mandatory.

### II. State Management
State MUST be kept as local as possible. Global state SHOULD only be used when state needs to be accessed by multiple independent components across the application. Predictable state changes are required to ensure ease of debugging and testing.

### III. Responsive & Premium Aesthetics
The application MUST be fully responsive and provide a premium user experience across all device sizes. Visual excellence is a priority; use modern web design practices, curated color palettes, smooth gradients, and micro-animations to enhance user engagement. Ad-hoc utility classes MUST be avoided in favor of predefined design system tokens.

### IV. Testing Requirements
Critical business logic and core components MUST have adequate test coverage. Unit tests are required for utilities, custom hooks, and complex state logic. Integration tests are required for critical user flows and component interactions.

### V. Code Quality & Consistency
Code MUST be clean, readable, and well-documented. Linter rules MUST be respected. Code formatters (like Prettier) MUST be used to ensure consistent styling. Naming conventions MUST be clear and descriptive.

## Minimum Technology Stack

- **Core Framework**: React.js.
- **Styling**: Vanilla CSS. TailwindCSS is explicitly prohibited unless actively requested. A core design system with all tokens and utilities MUST be established initially in `index.css`.
- **Build Tool**: Vite (for SPA) or Next.js (if server-side rendering/static generation is required).
- **Language**: JavaScript (ES6+) or TypeScript (preferred for type safety).

## Development Workflow

1. **Plan and Understand**: Fully understand the requirements and draw inspiration for modern, dynamic designs. Outline the necessary features.
2. **Build the Foundation**: Start by creating/modifying the central CSS file. Implement the core design system.
3. **Create Components**: Build necessary components using the predefined styles.
4. **Assemble Pages**: Incorporate the design and components into the main application. Ensure proper routing and responsive layouts.
5. **Polish and Optimize**: Review the overall user experience. Add micro-animations and smooth transitions. Ensure fast performance and SEO best practices (Title tags, Semantic HTML, etc.).

## Governance

This Constitution supersedes all other practices for the project. All Pull Requests and code reviews MUST verify compliance with these core principles and aesthetic guidelines. Any amendments to this Constitution require documentation, justification, and approval.

**Version**: 1.0.0 | **Ratified**: 2026-05-08 | **Last Amended**: 2026-05-08
