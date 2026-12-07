---
title: "You Collected All Your SBOMs. Now What?"
description: "Generating SBOMs is the easy part. A hands-on look at the questions a pile of SBOMs should answer, how BOMHort answers them through its API, and what has landed in BOMHort since the rename."
keywords: "SBOM management, what to do with SBOMs, SBOM vulnerability check, OSV, VEX, OpenVEX, license compliance, Cyber Resilience Act, MCP, BOMHort, OpenSSF"
summary: "You made 1,000 SBOMs. Now someone asks which of your apps use a broken library. A hands-on look at turning that pile into answers with BOMHort."
---

By [Daniel-park10](https://github.com/Daniel-park10) and [Tisya Gupta](https://github.com/Tisya-Gupta), BOMHort community contributors

You made 1,000 SBOMs. Nice! Now someone asks, "Which of our apps use that broken library?"
If your answer is "let me open the folder...", this post is for you.

## Start with biscuits

Flip over a biscuit packet and you will see a list: flour, sugar, oil, salt. That list tells
you what is inside.

Software has one too. It is called an SBOM (Software Bill of Materials), and it lists every
small piece of code, called a library, that the software is made of. One entry in an SBOM
looks like this:

```json
{
  "name": "log4j-core",
  "version": "2.14.1",
  "purl": "pkg:maven/org.apache.logging.log4j/log4j-core@2.14.1"
}
```

The `purl` (package URL) is the important part. It names the ecosystem, the package and the
exact version, and it is what every tool in the chain uses to match a package against
vulnerability and license data.

No SBOM yet? [Syft](https://github.com/anchore/syft) makes one in a single command:

```bash
syft dir:. -o spdx-json=my-app.spdx.json
```

## The pile problem

A big company does not have one piece of software. It has hundreds. So you collect all the
lists and feel proud. Then you look at the pile: 1,000 files, and nobody is going to read
them by hand.

A pile of lists does not keep you safe. Answers keep you safe.

## Four questions every pile should answer

- **What is inside?** If someone says "library X is broken", you should know which software
  uses it in seconds, not in two weeks.
- **Is anything unsafe?** Some libraries have known bugs, and each one gets an ID such as a
  CVE. Every list has to be checked against a database of known bugs. BOMHort uses
  [OSV](https://osv.dev).
- **Are we allowed to use it?** Every library comes with a license, the maker's rules. Some
  say "use me freely", others say "use me, but share your code too", and your company may
  not want that.
- **Who owns it?** Finding a bug is half the job. Someone has to fix it, so you need to know
  which team owns which software.

Once BOMHort is running (see "Try it" below), each question is one call to the API:

```bash
# 1. What is inside? Which SBOMs contain log4j?
curl "http://localhost:8080/api/v1/packages/search?q=log4j"

# 2. Is anything unsafe? Which projects are affected by this CVE?
curl http://localhost:8080/api/v1/vulnerabilities/CVE-2024-45338/affected-projects

# 3. Are we allowed to use it?
curl http://localhost:8080/api/v1/licenses/compliance

# 4. Who owns it? (cluster > namespace > project)
curl http://localhost:8080/api/v1/fleet
```

Three small tips:

- **Bugs have many names.** The same flaw can be a CVE, a GHSA and a GO ID at once. BOMHort
  stores the aliases OSV reports, so any of those names finds it.
- **Add a GitHub token** (`GITHUB_TOKEN` in `.env`). BOMHort asks GitHub for licenses that an
  SBOM leaves as `NOASSERTION`, and without a token GitHub allows only 60 requests per hour.
- **Tag owners from CI.** Send the team along with the upload. This needs
  `AUTH_ENABLED=true` and an API key from `API_KEYS`:

```bash
BOMHORT=http://localhost:8080
curl -X POST \
  "$BOMHORT/api/v1/sboms/upload?cluster=prod-eu&namespace=payments&project=payment-service" \
  -H "X-API-Key: $BOMHORT_API_KEY" \
  -H "X-Filename: payment-service.spdx.json" \
  --data-binary @payment-service.spdx.json
```

## "Bug found!" x 500

A scanner can shout "Bug found!" five hundred times, but many of those bugs cannot hurt you.
Maybe you never call the broken part of the library.

This is where VEX (Vulnerability Exploitability eXchange) helps. It is a small statement
that says: "Yes, the bug is there. No, it does not affect us. Here is why." The scary list
becomes a short list.

To add one, put an OpenVEX file such as `my-app.openvex.json` in the `sboms/` folder. The
silenced finding stays visible, marked `not_affected`, so an auditor can still see why it
was closed. A statement only applies to the SBOMs whose packages it names, because "we never
use that part" can be true for your app and false for the app next door.

## Why now

Europe's Cyber Resilience Act (CRA) has made vulnerability reporting a legal duty: its
reporting obligations have applied since September 2026. Companies must know what is inside
their software and show how fast they fix problems. "We have SBOMs" is no longer enough; you
have to be able to use them.

Auditors usually want a file, not a dashboard. One call returns every finding as CSV:

```bash
curl -o vulnerabilities.csv "http://localhost:8080/api/v1/reports/vulnerabilities?format=csv"
```

## What is new since the rename

When SeeBOM became BOMHort, the platform already ingested SPDX and CycloneDX, checked OSV and
applied VEX. A lot has landed since then:

- **An MCP server.** AI assistants can query your SBOM data through a read-only
  [Model Context Protocol](https://docs.bomhort.dev/docs/mcp/) server.
- **Project-centric API and CSV export.** One project view across all of its SBOMs, with
  de-duplicated counts, and the vulnerability report as a CSV file.
- **SBOM quality score.** Each SBOM is scored against the NTIA and BSI TR-03183 minimum
  elements, so you can see which producers send SBOMs that look complete but are not.
  See [SBOM quality](https://docs.bomhort.dev/docs/sbom-quality/).
- **Reachability evidence.** Results from tools like govulncheck can be stored per finding,
  so "not reachable" comes with evidence instead of a comment.
  See [reachability](https://docs.bomhort.dev/docs/reachability/).
- **Private advisories.** Your own advisories, written in the OSV format, are matched next to
  the public ones. See [private vulnerabilities](https://docs.bomhort.dev/docs/private-vulnerabilities/).
- **Exploit references.** Findings are linked to known exploits from Metasploit, Nuclei and
  Exploit-DB, which helps decide what to fix first.
- **Transparency Exchange API.** Other tools can fetch an SBOM by reference and get the exact
  bytes the producer published. See [TEA](https://docs.bomhort.dev/docs/tea/).
- **Concluded vs. declared licenses.** BOMHort compares the license a package declares with
  what ClearlyDefined concluded, flags the difference, and can export a NOTICE file per SBOM
  or per project.

Next on the [roadmap](https://docs.bomhort.dev/docs/roadmap/) is a vulnerability register: a
record per finding with severity, the remediation decision and when it should be fixed.

## Where BOMHort fits

BOMHort turns your pile into one dashboard. It:

- reads thousands of SBOMs in SPDX and CycloneDX
- scans them for vulnerabilities using OSV
- checks licenses against your rules
- hides false alarms with VEX statements
- groups everything by cluster, namespace and project

![How SBOMs flow through BOMHort, from sources to the API](/images/blog/sbom-pipeline.svg)

Read the diagram from left to right. SBOMs come in from a folder, a bucket or CI, the
watcher queues each new file once, and the workers parse it, check it against OSV and the
package registries, and store the result in ClickHouse. Every night the cve-refresher checks
the known packages again, so a CVE published tomorrow still finds the image you scanned
today. Everything on the right, the dashboard, the MCP server and your own scripts, reads
through the same API. Work like the OSV check is done once per
distinct package for the whole fleet, so a thousand images with the same library cost the
same as one.

The MCP server is read-only, so an assistant can look but never change anything. To use it
with Claude Desktop, add this to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "bomhort": {
      "command": "/usr/local/bin/mcp-server",
      "env": {
        "MCP_API_BASE_URL": "http://localhost:8080"
      }
    }
  }
}
```

Then just ask: "Which of our SBOMs ship CVE-2024-45338?" Keep in mind that text inside an
SBOM comes from whoever uploaded it, so treat it as untrusted input.

## Try it

You need Docker with Docker Compose v2.20 or newer. Then:

```bash
# 1. Clone the repo
git clone https://github.com/seebom-labs/BOMHort.git && cd BOMHort
cp .env.example .env

# 2. Start everything
make dev

# 3. Add your SBOMs
cp ~/my-sboms/*.json sboms/

# 4. Open http://localhost:8090
```

Not working? Check `curl http://localhost:8080/readyz` first. The
[Getting Started guide](https://docs.bomhort.dev/docs/getting-started/) covers the details.

Want it on Kubernetes? One line:

```bash
helm install bomhort oci://ghcr.io/seebom-labs/bomhort/charts/bomhort
```

## The big idea

Making an SBOM is like writing the ingredient list. Using it is like reading the list,
spotting the danger and fixing it. Step one is easy. Step two is where safety really begins.

## Get involved

BOMHort keeps improving with every release. Try it on your own SBOMs, and if you get stuck,
ask in **#bomhort** on the [OpenSSF Slack](https://slack.openssf.org/)
([open the channel](https://openssf.slack.com/archives/C0BRN8MEWFL) once you have joined).
You can also join the community meeting every other Tuesday at 15:00 UTC, read the
[documentation](https://docs.bomhort.dev), star the
[GitHub repository](https://github.com/seebom-labs/BOMHort), or pick a good first issue and
send a pull request. Everyone is welcome.
