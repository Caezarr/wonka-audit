/**
 * Value of the flag at argv[i]. Throws when the value is missing or is the
 * next flag, so "--out --local" no longer writes the report to "./--local".
 * @param {string[]} argv
 * @param {number} i
 * @param {string} flag
 * @returns {string}
 */
function takeValue(argv, i, flag) {
  const value = argv[i + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`Missing value for ${flag}`);
  }
  if (value.trim() === "") {
    throw new Error(`Empty value for ${flag}`);
  }
  return value;
}

export function parseArgs(argv) {
  const args = {
    preview: false,
    local: false,
    upload: false,
    includeExamples: false,
    noContent: false,
    noOpen: false,
    metadataOnly: false,
    explainPrivacy: false,
    compare: null,
    aggregate: null,
    share: null,
    shareUrl: null,
    signPrivateKey: null,
    verifySignature: null,
    publicKey: null,
    minCohortSize: 5,
    org: "local",
    team: null,
    period: "baseline",
    runLabel: null,
    trainingDate: null,
    since: null,
    until: null,
    out: null,
    outProvided: false
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--preview") args.preview = true;
    else if (arg === "--local") args.local = true;
    else if (arg === "--upload") args.upload = true;
    else if (arg === "--compare") args.compare = [takeValue(argv, i++, arg), takeValue(argv, i++, arg)];
    else if (arg === "--aggregate") args.aggregate = takeValue(argv, i++, arg);
    else if (arg === "--share") {
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) args.share = argv[++i];
      else args.share = true;
    }
    else if (arg === "--share-url") args.shareUrl = takeValue(argv, i++, arg);
    else if (arg === "--sign-private-key") args.signPrivateKey = takeValue(argv, i++, arg);
    else if (arg === "--verify-signature") args.verifySignature = takeValue(argv, i++, arg);
    else if (arg === "--public-key") args.publicKey = takeValue(argv, i++, arg);
    else if (arg === "--min-cohort-size") {
      const size = Number(takeValue(argv, i++, arg));
      if (!Number.isInteger(size) || size < 3) throw new Error("--min-cohort-size must be an integer of at least 3");
      args.minCohortSize = size;
    }
    else if (arg === "--include-examples") args.includeExamples = true;
    else if (arg === "--no-content") args.noContent = true;
    else if (arg === "--no-open") args.noOpen = true;
    else if (arg === "--metadata-only") {
      args.metadataOnly = true;
      args.noContent = true;
    }
    else if (arg === "--explain-privacy") args.explainPrivacy = true;
    else if (arg === "--org") args.org = takeValue(argv, i++, arg);
    else if (arg === "--team") args.team = takeValue(argv, i++, arg);
    else if (arg === "--period") args.period = takeValue(argv, i++, arg);
    else if (arg === "--run-label") args.runLabel = takeValue(argv, i++, arg);
    else if (arg === "--training-date") args.trainingDate = takeValue(argv, i++, arg);
    else if (arg === "--since") args.since = takeValue(argv, i++, arg);
    else if (arg === "--until") args.until = takeValue(argv, i++, arg);
    else if (arg === "--out") {
      args.out = takeValue(argv, i++, arg);
      args.outProvided = true;
    }
    else throw new Error(`Unknown argument: ${arg}`);
  }

  return args;
}

export function printHelp() {
  console.log(`Wonka AI Usage Audit

Usage:
  npx wonka-audit
  npx wonka-audit --preview
  npx wonka-audit --explain-privacy
  npx wonka-audit --out ./wonka-audit
  npx wonka-audit --local --since 2026-06-01 --until 2026-06-30 --out ./wonka-audit
  npx wonka-audit --compare baseline.json checkpoint.json --out ./wonka-audit

Options:
  no arguments           Generate a local PDF on your Desktop
  --preview              Show detected sources without full reporting
  --local                Generate local HTML + PDF + JSON + Markdown report
  --upload               Not implemented; this MVP is local-only
  --explain-privacy      Explain local reads, outputs and network behavior
  --compare <a> <b>      Compare two audit JSON exports
  --aggregate <dir>      Aggregate compatible exports with cohort suppression
  --share [audit.json]   Also create an opt-in public microsite; path is optional
  --share-url <url>      Canonical public URL used by LinkedIn/Open Graph
  --sign-private-key <p> Sign the audit manifest with an Ed25519 PEM key
  --verify-signature <p> Verify a manifest signature envelope and exit
  --public-key <path>    Ed25519 PEM public key used for verification
  --min-cohort-size <n>  Privacy threshold for aggregation, default: 5, minimum: 3
  --org <slug>           Client slug, default: local
  --team <slug>          Optional team slug
  --period <label>       Optional report label, default: baseline
  --run-label <label>    Optional folder label for the current run
  --training-date <date> Optional date used to derive a collection window
  --since <date>         Explicit window start
  --until <date>         Explicit window end
  --include-examples     Reserved for redacted examples
  --no-content           Disable local prompt/message text classification
  --metadata-only        Alias for --no-content; do not classify prompt/message text
  --no-open              Do not open the local share preview in a browser
  --out <path>           Output directory, default: Desktop/Wonka AI Audit
`);
}
