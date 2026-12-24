#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

function isValidMeasurement(sample) {
  return Boolean(
    sample &&
    sample.browser === "chromium" &&
    Number.isSafeInteger(sample.requests) &&
    sample.requests >= 0 &&
    Number.isSafeInteger(sample.encodedBytes) &&
    sample.encodedBytes >= 0 &&
    typeof sample.measuredAt === "string" &&
    Number.isFinite(Date.parse(sample.measuredAt))
  );
}

function isSafeRunId(value) {
  return /^[1-9][0-9]*$/.test(String(value));
}

function isSafeArtifactSize(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 10 * 1024 * 1024;
}

function isSafeArchiveEntry(entry) {
  if (typeof entry !== "string" || entry.length === 0) return false;
  if (entry.startsWith("/") || entry.includes("\\") || entry.includes("\0")) return false;
  if (/^[a-zA-Z]:/.test(entry)) return false;
  const segments = entry.split("/");
  return segments.every(segment => segment !== "" && segment !== "." && segment !== "..");
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  const repository = process.env.GITHUB_REPOSITORY;
  const apiBase = process.env.GITHUB_API_URL || "https://api.github.com";
  const currentRun = String(process.env.GITHUB_RUN_ID || "");
  const outputDir = process.env.PERFORMANCE_HISTORY_DIR || "performance-history/history";
  if (!token || !repository || !currentRun) {
    throw new Error("GITHUB_TOKEN, GITHUB_REPOSITORY, and GITHUB_RUN_ID are required");
  }

  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  async function getJson(url) {
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error("GitHub API request failed (" + response.status + "): " + url);
    return response.json();
  }

  const [owner, repo] = repository.split("/");
  if (!owner || !repo || repository.split("/").length !== 2) {
    throw new Error("GITHUB_REPOSITORY must use owner/repository format");
  }
  const root = apiBase.replace(/\/$/, "") + "/repos/" + owner + "/" + repo;
  const workflowUrl = root + "/actions/workflows/performance.yml/runs?branch=main&event=push&status=success&per_page=20";
  const runs = await getJson(workflowUrl);
  fs.mkdirSync(outputDir, { recursive: true });

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "performance-artifacts-"));
  let collected = 0;
  try {
    for (const run of (runs.workflow_runs || [])) {
      if (!isSafeRunId(run.id) || String(run.id) === currentRun) continue;
      try {
        const artifactData = await getJson(root + "/actions/runs/" + run.id + "/artifacts?per_page=100");
        const artifact = (artifactData.artifacts || [])
          .filter(item => !item.expired && item.name && item.name.startsWith("performance-history-"))
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
        if (!artifact || !isSafeRunId(artifact.id)) continue;
        if (!isSafeArtifactSize(artifact.size_in_bytes)) {
          process.stderr.write("Skipping run " + run.id + ": artifact size is missing or exceeds 10 MiB\n");
          continue;
        }

        const downloadResponse = await fetch(root + "/actions/artifacts/" + artifact.id + "/zip", { headers });
        if (!downloadResponse.ok) {
          process.stderr.write("Skipping run " + run.id + ": artifact download returned " + downloadResponse.status + "\n");
          continue;
        }
        const archive = Buffer.from(await downloadResponse.arrayBuffer());
        if (archive.length > 10 * 1024 * 1024) {
          process.stderr.write("Skipping run " + run.id + ": downloaded artifact exceeds 10 MiB\n");
          continue;
        }

        const archivePath = path.join(tempDir, String(run.id) + ".zip");
        fs.writeFileSync(archivePath, archive);
        const entries = execFileSync("unzip", ["-Z1", archivePath], { encoding: "utf8" })
          .split(/\r?\n/)
          .filter(Boolean);
        const measurementEntry = entries.find(entry => path.posix.basename(entry) === "homepage-resource-budget.json");
        if (!isSafeArchiveEntry(measurementEntry) || path.posix.basename(measurementEntry) !== "homepage-resource-budget.json") continue;

        const raw = execFileSync("unzip", ["-p", archivePath, measurementEntry], {
          encoding: "utf8",
          maxBuffer: 5 * 1024 * 1024
        });
        const sample = JSON.parse(raw);
        if (!isValidMeasurement(sample)) {
          process.stderr.write("Skipping run " + run.id + ": incompatible or invalid measurement\n");
          continue;
        }
        const destination = path.join(outputDir, String(run.id) + ".json");
        fs.writeFileSync(destination, JSON.stringify(sample, null, 2) + "\n");
        collected += 1;
      } catch (error) {
        process.stderr.write("Skipping run " + run.id + ": " + error.message + "\n");
      }
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
  console.log("Collected " + collected + " prior comparable Chromium measurement(s).");
}

module.exports = {
  isValidMeasurement,
  isSafeRunId,
  isSafeArtifactSize,
  isSafeArchiveEntry
};

if (require.main === module) main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
