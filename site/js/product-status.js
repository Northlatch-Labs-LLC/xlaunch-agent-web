/* Single source of truth for Xlaunch product availability consumed by marketing
   and product pages. Static HTML already carries the matching badge text so core
   content never relies on JS; this manifest keeps interactive components aligned. */
(function () {
  "use strict";
  var relVer = (window.XL && window.XL.releaseVersion) || "0.3.0-beta.6";
  var PRODUCTS = {
    gateway: {
      name: "Xlaunch Gateway",
      status: "live",
      badge: "Live",
      summary: "Hosted multi-model proxy, scoped keys, budgets, failover, and audit ledger.",
      ctaText: "Explore Gateway",
      ctaHref: "/product/gateway"
    },
    harness: {
      name: "Xlaunch Harness",
      status: "beta",
      badge: "Beta \u00b7 v" + relVer,
      version: relVer,
      summary: "Local coding agent with 21 tools, workspace sandboxes, approval gates, and JSONL replay.",
      ctaText: "Explore Harness",
      ctaHref: "/product/harness"
    },
    deploy: {
      name: "Xlaunch Deploy",
      status: "planned",
      badge: "Planned",
      summary: "Hosted scheduled agent runners with centralized secrets and concurrency controls.",
      ctaText: "View Deploy status",
      ctaHref: "/product/deploy"
    },
    teamPilot: {
      name: "Team Pilot",
      status: "beta",
      badge: "Pilot",
      summary: "Shared workspace budgets, model allowlists, CSV exports, webhook alerts, and pilot onboarding.",
      ctaText: "Plan a technical evaluation",
      ctaHref: "/contact-sales"
    }
  };

  window.XL_PRODUCTS = PRODUCTS;

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-product-badge]").forEach(function (el) {
      var key = el.getAttribute("data-product-badge");
      var p = PRODUCTS[key];
      if (!p) return;
      el.className = "status status-" + p.status;
      el.textContent = "";
      var dot = document.createElement("i");
      dot.setAttribute("aria-hidden", "true");
      el.appendChild(dot);
      el.appendChild(document.createTextNode(p.badge));
    });
  });
})();
