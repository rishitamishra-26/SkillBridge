const isValidUrl = (value) => {
  if (!value) return false;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && Boolean(url.hostname);
  } catch {
    return false;
  }
};

const verifyEvidence = async (evidence) => {
  const signals = [];
  if (!evidence.title?.trim() || !evidence.description?.trim()) {
    return { status: "more_evidence_required", message: "Add a title and description before submitting.", signals };
  }
  if (evidence.link || evidence.fileUrl) {
    const validUrl = evidence.link ? isValidUrl(evidence.link) : true;
    if (!validUrl) return { status: "rejected", message: "The evidence URL is invalid.", signals };
    signals.push("URL format validated");
  } else {
    return { status: "needs_review", message: "Evidence was received and needs a reviewer because no source URL or file was provided.", signals };
  }
  if (evidence.type === "github" && !/github\.com/i.test(evidence.link || "")) {
    return { status: "rejected", message: "GitHub evidence must use a github.com URL.", signals };
  }
  if (["credential", "certificate"].includes(evidence.type) && !evidence.issuer && !evidence.credentialId) {
    return { status: "needs_review", message: "Add issuer or credential information for review.", signals };
  }
  signals.push("Required information present");
  return { status: "needs_review", message: "Basic validation passed; external authenticity review is still required.", signals };
};

module.exports = { verifyEvidence, isValidUrl };
