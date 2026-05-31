---
name: Clerk appearance cardBox styling
description: How to make the Clerk sign-in/sign-up card visually appear — avoid the shadcn theme base, use CSS style objects on cardBox
---

## Rule
Do NOT use `theme: shadcn` from `@clerk/themes` as the base theme. It causes the card to be invisible (transparent background fighting with page background).

Instead, use `cssLayerName: "clerk"` with pure CSS style objects on `cardBox`.

## Why
The `shadcn` theme applies `!bg-transparent` broadly and can override `cardBox` background in Tailwind v4 environments, making the card blend invisibly into the page background.

## How to apply
```typescript
const clerkAppearance = {
  cssLayerName: "clerk",         // NO theme: shadcn
  variables: { colorPrimary: "...", ... },
  elements: {
    cardBox: {
      background: "#ffffff",     // CSS object, not Tailwind class
      borderRadius: "1.25rem",
      boxShadow: "0 8px 32px rgba(0,0,0,0.10)",
      border: "1px solid hsl(30,20%,82%)",
    },
    card: { boxShadow: "none", border: "none", background: "transparent" },
    // ... rest as CSS objects too
  },
};
```

Also update `index.css` to: `@layer theme, base, clerk, components, utilities;`
And `vite.config.ts` to: `tailwindcss({ optimize: false })`
