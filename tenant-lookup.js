(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  var form = $("lookupForm");
  var domainField = $("domainName");
  var domainError = $("domainError");
  var lookupButton = $("submitLookupButton");
  var lookupLoader = $("submitLookupButtonSpinner");
  var lookupLabel = $("submitLookupButtonLabel");
  var notFound = $("notFoundBox");
  var errorAlert = $("errorAlert");
  var resultsCard = $("resultsCard");
  var tenantIdSpan = $("tenantId");
  var tenantRegionSpan = $("region");
  var tenantScopeSpan = $("scope");
  var entraReturnError = $("entra-return-error");
  var copyButton = $("copyButton");

  var tenantIdRegex = /^https:\/\/login\.microsoftonline\.(?:us|com)\/([\dA-Fa-f]{8}-[\dA-Fa-f]{4}-[\dA-Fa-f]{4}-[\dA-Fa-f]{4}-[\dA-Fa-f]{12})\/oauth2\/authorize$/;

  var REGIONS = {
    USGov: "Entra ID Government: Arlington",
    USG: "Entra ID Government: Fairfax",
    WW: "Entra ID Global",
    NA: "Entra ID Global: North America",
    EU: "Entra ID Global: Europe",
    AS: "Entra ID Global: Asia Pacific",
    OC: "Entra ID Global: Oceania",
    DE: "Entra ID Germany"
  };
  var SCOPES = {
    DOD: "DOD",
    DODCON: "GCC High",
    GCC: "GCC"
  };

  function setLoading(loading) {
    lookupButton.setAttribute("aria-disabled", loading ? "true" : "false");
    lookupLoader.hidden = !loading;
    lookupLabel.textContent = loading ? "Looking up" : "Look up";
  }

  function clearResults() {
    notFound.hidden = true;
    errorAlert.hidden = true;
    resultsCard.hidden = true;
    domainError.hidden = true;
    domainField.removeAttribute("aria-invalid");
  }

  function showResult(data) {
    var match = typeof data.authorization_endpoint === "string" &&
      data.authorization_endpoint.match(tenantIdRegex);
    if (!match) {
      errorAlert.hidden = false;
      return;
    }

    var isGov = data.tenant_region_scope === "USGov" || data.tenant_region_scope === "USG";
    tenantIdSpan.textContent = match[1];
    tenantRegionSpan.textContent = REGIONS[data.tenant_region_scope] || "Other (most likely Entra ID Global)";
    tenantScopeSpan.textContent = SCOPES[data.tenant_region_sub_scope] || (isGov ? "Untagged" : "Not applicable");
    copyButton.textContent = "Copy";
    resultsCard.hidden = false;
  }

  async function lookupTenant() {
    clearResults();
    var domainName = domainField.value.trim();
    if (domainName === "") {
      domainError.hidden = false;
      domainField.setAttribute("aria-invalid", "true");
      domainField.focus();
      return;
    }

    setLoading(true);
    try {
      var url = "https://login.microsoftonline.com/" + encodeURIComponent(domainName) +
        "/.well-known/openid-configuration";
      var response = await fetch(url);

      if (response.ok) {
        showResult(await response.json());
      } else if (response.status === 400) {
        var message = "";
        try { message = (await response.json()).error || ""; } catch (e) { /* non-JSON body */ }
        entraReturnError.textContent = message;
        notFound.hidden = false;
      } else {
        errorAlert.hidden = false;
      }
    } catch (err) {
      console.log(err);
      errorAlert.hidden = false;
    } finally {
      setLoading(false);
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (lookupButton.getAttribute("aria-disabled") === "true") { return; }
    lookupTenant();
  });

  copyButton.addEventListener("click", async function () {
    try {
      await navigator.clipboard.writeText(tenantIdSpan.textContent);
      copyButton.textContent = "Copied";
    } catch (err) {
      copyButton.textContent = "Copy failed";
    }
    setTimeout(function () { copyButton.textContent = "Copy"; }, 2000);
  });
})();
