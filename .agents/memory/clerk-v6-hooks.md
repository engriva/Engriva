---
name: Clerk v6 custom flow hooks
description: In @clerk/react v6, useSignIn/useSignUp for custom auth forms must be imported from @clerk/react/legacy, not @clerk/react
---

## Rule
Always import `useSignIn` and `useSignUp` from `@clerk/react/legacy` (not `@clerk/react`) when building custom auth forms that need `isLoaded`, `signIn`, `signUp`, `setActive`.

The v6 default export from `@clerk/react` returns `SignInSignalValue` / `SignUpSignalValue` (signals API) which does NOT have these properties.

## Why
Clerk v6 introduced a signals-based API. The new `useSignIn()` from `@clerk/react` returns a reactive signal value incompatible with the old destructuring pattern. The legacy hooks preserve the classic `{ isLoaded, signIn, setActive }` shape.

## How to apply
```typescript
// CORRECT for custom flows:
import { useSignIn, useSignUp } from "@clerk/react/legacy";
const { isLoaded, signIn, setActive } = useSignIn();

// WRONG (v6 default, signals API — no isLoaded):
import { useSignIn } from "@clerk/react";
```

## Additional notes
- `authenticateWithRedirect` for OAuth is on `signIn` object (not `useClerk()`): `signIn.authenticateWithRedirect({ strategy: "oauth_google", ... })`
- SSO callback redirect URL for custom sign-up should be `${basePath}/sign-in/sso-callback`
- `attemptFirstFactor` for password reset: `signIn.attemptFirstFactor({ strategy: "reset_password_email_code", code, password })`
