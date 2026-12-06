import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { MapPin, RotateCcw, TriangleAlert } from "lucide-react";

import appCss from "../styles.css?url";
import designSystemCss from "../design-system.css?url";
import { DriverStateProvider } from "@/components/driver-state";
import { Button } from "@/components/ui/button";
import { installStaleChunkRecovery } from "@/lib/stale-chunk-recovery";

// A tab left open across a deploy or dev-server restart points at chunk files
// that no longer exist; its links would silently do nothing without this.
installStaleChunkRecovery();

function AppState({
  eyebrow,
  title,
  description,
  icon,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="app-shell app-state-shell">
      <header className="app-state-bar">
        <span className="app-state-brand">Onny4 taxis</span>
        <small>Fleet OS</small>
      </header>
      <main className="app-main app-state-main" id="main-content">
        <section className="app-state" aria-labelledby="app-state-title">
          <span className="app-state-icon" aria-hidden="true">
            {icon}
          </span>
          <p className="eyebrow">{eyebrow}</p>
          <h1 id="app-state-title">{title}</h1>
          <p>{description}</p>
          <div className="app-state-actions">{children}</div>
        </section>
      </main>
    </div>
  );
}

function NotFoundComponent() {
  const router = useRouter();
  return (
    <AppState
      eyebrow="Route unavailable · 404"
      title="Page not found"
      description="That address is not part of this fleet console. Open your inbox to pick up where you left off."
      icon={<MapPin />}
    >
      <Button asChild>
        <Link to="/chat">Open inbox</Link>
      </Button>
      <Button variant="outline" onClick={() => router.history.back()}>
        Go back
      </Button>
    </AppState>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <AppState
      eyebrow="Load state · Recoverable"
      title="This page didn't load"
      description="The console hit a temporary problem. Try again, or open your inbox to pick a different workspace."
      icon={<TriangleAlert />}
    >
      <Button
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        <RotateCcw aria-hidden="true" />
        Try again
      </Button>
      <Button variant="outline" asChild>
        <Link to="/chat">Open inbox</Link>
      </Button>
    </AppState>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#20BA00" },
      { title: "Onny4 taxis · Fleet Command" },
      {
        name: "description",
        content:
          "Onny4 taxis fleet operations: vehicles, drivers, compliance, dispatch, and company money in one console.",
      },
      { property: "og:title", content: "Onny4 taxis · Fleet Command" },
      {
        property: "og:description",
        content:
          "Onny4 taxis fleet operations: vehicles, drivers, compliance, dispatch, and company money in one console.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      {
        rel: "preload",
        href: "/fonts/manrope-latin.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "stylesheet",
        href: designSystemCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <DriverStateProvider>
        <Outlet />
      </DriverStateProvider>
    </QueryClientProvider>
  );
}
