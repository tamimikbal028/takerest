import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import Home from "@/app/home/page";
import Login from "@/app/auth/login/page";
import Register from "@/app/auth/register/page";

// Route configuration
interface RouteConfig {
  path: string;
  Component: LazyExoticComponent<ComponentType> | ComponentType;
  requireAuth: boolean;
  title: string;
  preload?: boolean;
  category?: string;
  display: boolean;
  meta?: {
    description?: string;
    keywords?: string[];
    ogTitle?: string;
  };
}

export const routes: RouteConfig[] = [
  // Public routes
  {
    path: "/login",
    display: true,
    Component: Login,
    requireAuth: false,
    title: "Login - Take Rest",
    category: "auth",
  },
  {
    path: "/register",
    display: true,
    Component: Register,
    requireAuth: false,
    title: "Register - Take Rest",
    category: "auth",
  },

  // Main Home
  {
    path: "/",
    display: true,
    Component: Home,
    requireAuth: true,
    title: "Home - Take Rest",
    preload: true,
    category: "main",
  },

  // Activities Management
  {
    path: "/activities",
    display: true,
    Component: lazy(() => import("@/app/activities/page")),
    requireAuth: true,
    title: "Activities - Take Rest",
    category: "main",
  },

  // Money Tracker (Takar Hisab)
  {
    path: "/finance",
    display: true,
    Component: lazy(() => import("@/app/finance/page")),
    requireAuth: true,
    title: "Daily Expense Tracker - Take Rest",
    category: "main",
  },

  // Independent Startup Funds Tracker
  {
    path: "/startup",
    display: true,
    Component: lazy(() => import("@/app/startup/page")),
    requireAuth: true,
    title: "Startup Funds - Take Rest",
    category: "main",
  },

  // Notes & Scratchpad
  {
    path: "/notes",
    display: true,
    Component: lazy(() => import("@/app/notes/page")),
    requireAuth: true,
    title: "Notes - Take Rest",
    category: "main",
  },

  // Daily Goals & Targets
  {
    path: "/goals",
    display: true,
    Component: lazy(() => import("@/app/goals/page")),
    requireAuth: true,
    title: "Goals & Targets - Take Rest",
    category: "main",
  },

  // Statistics
  {
    path: "/statistics",
    display: true,
    Component: lazy(() => import("@/app/statistics/page")),
    requireAuth: true,
    title: "Statistics - Take Rest",
    category: "main",
  },

  // Settings
  {
    path: "/settings",
    display: true,
    Component: lazy(() => import("@/app/settings/page")),
    requireAuth: true,
    title: "Settings - Take Rest",
    category: "utility",
  },

  // 404 route
  {
    path: "*",
    display: true,
    Component: lazy(() => import("@/app/shared/NotFound")),
    requireAuth: true,
    title: "Page Not Found",
    category: "error",
  },
];

export const getRouteByPath = (path: string) =>
  routes.find((route) => route.path === path);
