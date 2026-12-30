// After sign-in, the user returns to `next`. Only paths on this site are
// allowed, so a link like /sign-in?next=https://evil.example cannot send a
// freshly signed-in user to another website.
export function safeNext(value?: string | null): string | undefined {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : undefined;
}
