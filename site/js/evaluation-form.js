/* Validated technical evaluation lead form for /enterprise and /contact-sales. */
(function () {
  "use strict";
  var form = document.querySelector("[data-eval-form]");
  if (!form) return;

  var XL = window.XL || {};
  var summary = document.getElementById("eval-error-summary");
  var successBox = document.getElementById("eval-success");
  var submitBtn = document.getElementById("ev-submit");
  var startedSent = false;

  var topic = new URLSearchParams(location.search).get("topic");
  if (topic === "deploy") {
    var wEl = document.getElementById("ev-workload");
    if (wEl && !wEl.value) wEl.value = "Interested in Hosted Deploy scheduled agent runners: ";
  }

  form.addEventListener("focusin", function () {
    if (!startedSent) {
      startedSent = true;
      if (window.XLtrack) window.XLtrack("demo_form_started", { ctaLocation: location.pathname });
    }
  });

  function setFieldError(inputId, errId, msg) {
    var input = document.getElementById(inputId);
    var err = document.getElementById(errId);
    if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (err) {
      err.textContent = msg || "";
      err.hidden = !msg;
    }
  }

  function clearErrors() {
    setFieldError("ev-name", "err-name", "");
    setFieldError("ev-email", "err-email", "");
    setFieldError("ev-company", "err-company", "");
    setFieldError("ev-workload", "err-workload", "");
    if (summary) { summary.hidden = true; summary.textContent = ""; }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();
    if (successBox) { successBox.hidden = true; successBox.textContent = ""; }

    var name = document.getElementById("ev-name").value.trim();
    var email = document.getElementById("ev-email").value.trim();
    var company = document.getElementById("ev-company").value.trim();
    var workload = document.getElementById("ev-workload").value.trim();

    var errors = [];
    if (!name) { setFieldError("ev-name", "err-name", "Name is required."); errors.push("Name"); }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError("ev-email", "err-email", "Enter a valid work email.");
      errors.push("Work email");
    }
    if (!company) { setFieldError("ev-company", "err-company", "Company is required."); errors.push("Company"); }
    if (workload.length < 10) {
      setFieldError("ev-workload", "err-workload", "Describe your workload (at least 10 characters).");
      errors.push("Workload description");
    }

    if (errors.length) {
      if (summary) {
        summary.textContent = "Please fix the following fields before submitting: " + errors.join(", ") + ".";
        summary.hidden = false;
      }
      return;
    }

    if (!XL.gatewayUrl) {
      if (summary) {
        summary.textContent = "Gateway backend URL is not configured. Email contact@northlatch.tech directly.";
        summary.hidden = false;
      }
      return;
    }

    var attr = window.XLattribution || {};
    var payload = {
      name: name,
      email: email,
      company: company,
      workload: workload,
      currentProviders: document.getElementById("ev-providers").value.trim() || undefined,
      expectedVolume: document.getElementById("ev-volume").value.trim() || undefined,
      deploymentConstraints: document.getElementById("ev-deploy").value.trim() || undefined,
      timing: document.getElementById("ev-timing").value.trim() || undefined,
      website: (document.getElementById("ev-website") || {}).value || "",
      utmSource: attr.utmSource || undefined,
      utmMedium: attr.utmMedium || undefined,
      utmCampaign: attr.utmCampaign || undefined,
      referrer: attr.referrer || undefined,
      pagePath: location.pathname
    };

    submitBtn.disabled = true;
    var origText = submitBtn.textContent;
    submitBtn.textContent = "Submitting\u2026";

    fetch(XL.gatewayUrl + "/customer-api/evaluation-leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        return { ok: res.ok, status: res.status, body: body };
      });
    }).then(function (r) {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
      if (!r.ok) {
        var msg = (r.body && r.body.error && r.body.error.message) || ("Request failed (" + r.status + "). Email contact@northlatch.tech.");
        if (summary) { summary.textContent = msg; summary.hidden = false; }
        return;
      }
      if (window.XLtrack) window.XLtrack("demo_form_submitted", { ctaLocation: location.pathname });
      var ref = (r.body && r.body.reference) || "EVAL";
      form.hidden = true;
      if (successBox) {
        successBox.textContent = "";
        var wrap = document.createElement("div");
        wrap.style.display = "grid";
        wrap.style.gap = "8px";
        var h = document.createElement("strong");
        h.textContent = "Evaluation request recorded (" + ref + ")";
        var p1 = document.createElement("p");
        p1.textContent = "We logged your workload details for " + company + ". To pick a workshop slot right away or attach architecture notes, reply or email contact@northlatch.tech referencing " + ref + ".";
        var links = document.createElement("p");
        var a1 = document.createElement("a");
        a1.href = "/security";
        a1.textContent = "Review Security Architecture";
        var sep = document.createTextNode(" \u00b7 ");
        var a2 = document.createElement("a");
        a2.href = "/product/gateway";
        a2.textContent = "Explore Gateway Documentation";
        links.appendChild(a1);
        links.appendChild(sep);
        links.appendChild(a2);
        wrap.appendChild(h);
        wrap.appendChild(p1);
        wrap.appendChild(links);
        successBox.appendChild(wrap);
        successBox.hidden = false;
      }
    }, function () {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
      if (summary) {
        summary.textContent = "Could not reach Gateway intake endpoint. Please email contact@northlatch.tech directly.";
        summary.hidden = false;
      }
    });
  });
})();
