// Cloudflare Pages Function: Firebase's sign-in helper served from our own domain (Firebase › "Best practices for
// using signInWithRedirect on browsers that block third-party storage", option 3: proxy /__/auth/ to
// <project>.firebaseapp.com). With authDomain = legiochess.com (src/lib/cloud.ts, SELF_AUTH_HOSTS) the Google
// redirect comes back to https://legiochess.com/__/auth/handler, same site as the app, so Safari's tracking
// prevention and iPhone home-screen apps keep the result. FIREBASE_AUTH_HOST is set by scripts/deploy.mjs from the
// build's Firebase config. Only /__/auth/* is passed on; anything else under /__/ is 404.
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const host = env.FIREBASE_AUTH_HOST;
  const allowed = url.pathname.startsWith("/__/auth/");
  if (!allowed || !host || !/^[a-z0-9-]+\.firebaseapp\.com$/.test(host)) return new Response("Not found", { status: 404 });
  const target = new URL(url.pathname + url.search, `https://${host}`);
  const headers = new Headers(request.headers);
  headers.delete("cookie");
  const res = await fetch(target, {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
    redirect: "manual",
  });
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers });
}
