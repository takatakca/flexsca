import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSeo } from "@/lib/seo";

const HOME = "FLEXS — Find local professionals in Quebec";

/** Browser-tab titles for pages that do not set their own. Rendered before the routes, so a page's own title wins. */
const TITLES: [RegExp, string][] = [
  [/^\/$/, HOME],
  [/^\/post-job\/success/, "Request sent"],
  [/^\/post-job/, "Request quotes"],
  [/^\/my-requests/, "Your requests"],
  [/^\/customer-notifications/, "Notifications"],
  [/^\/pro$/, "For professionals"],
  [/^\/about/, "About FLEXS"],
  [/^\/affiliates/, "Affiliates"],
  [/^\/support/, "Support"],
  [/^\/terms/, "Terms of use"],
  [/^\/privacy/, "Privacy policy"],
  [/^\/cookies/, "Cookie policy"],
  [/^\/open-in-app/, "Open in the app"],
  [/^\/profile\//, "Professional profile"],
  [/^\/auth\/login/, "Login"],
  [/^\/auth\/welcome/, "Welcome"],
  [/^\/auth\/forgot-password/, "Forgot your password"],
  [/^\/auth\/reset-password/, "Choose a new password"],
  [/^\/auth\/check-email/, "Check your email"],
  [/^\/auth\//, "Sign in"],
  [/^\/onboarding/, "Set up your professional account"],
  [/^\/app\/dashboard/, "Overview"],
  [/^\/app\/leads/, "Leads"],
  [/^\/app\/responses/, "Responses"],
  [/^\/app\/reminders/, "Reminders"],
  [/^\/app\/notifications/, "Updates"],
  [/^\/app\/settings\/credits/, "Credits and billing"],
  [/^\/app\/settings/, "Settings"],
  [/^\/app\/admin/, "Administration"],
  [/^\/app/, "Workspace"],
];

/** Descriptions and canonical addresses for public pages that do not set their own (src/lib/seo.ts). French: src/i18n/fr.json. */
const DESCRIPTIONS: Record<string, string> = {
  "/services": "Browse all the services available on FLEXS. Choose one, describe your project and receive quotes from local professionals in Quebec.",
  "/pro": "Join FLEXS as a professional: receive requests from customers in your trade and your area in Quebec, and reply with your quotes.",
  "/about": "FLEXS connects people in Quebec with local professionals. Learn who we are and how the service works.",
  "/press": "Press information about FLEXS, the Quebec marketplace for local professionals, and how to reach the team.",
  "/affiliates": "FLEXS does not run an affiliate programme at the moment. This page explains where things stand.",
  "/cookies": "How FLEXS uses cookies and similar technologies, and the choices you have.",
  "/terms": "The terms that apply when you use FLEXS as a customer or as a professional.",
  "/privacy": "How FLEXS collects, uses and protects personal information, and the rights you have.",
  "/post-job": "Describe your project in a few steps and receive quotes from local professionals in Quebec. Posting a request is free.",
};

export default function RouteTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const match = TITLES.find(([pattern]) => pattern.test(pathname));
    if (!match) return;
    document.title = match[1] === HOME ? HOME : `${match[1]} | FLEXS`;
  }, [pathname]);
  const described = Object.prototype.hasOwnProperty.call(DESCRIPTIONS, pathname) ? pathname : undefined;
  useSeo({ path: described, description: described ? DESCRIPTIONS[described] : undefined });
  return null;
}
