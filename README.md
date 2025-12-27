# SCaForge Smart Contract Audit Action

[![GitHub Marketplace](https://img.shields.io/badge/Marketplace-SCaForge%20Audit-blue?logo=github)](https://github.com/marketplace/actions/scaforge-smart-contract-audit)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Run AI-powered security audits on your Solidity smart contracts with [SCaForge](https://scaforge.io). This GitHub Action integrates seamlessly into your CI/CD pipeline to catch vulnerabilities before they reach production.

## Features

- 🔍 **AI-Powered Analysis** - Leverages advanced AI models to detect vulnerabilities
- 🛡️ **Comprehensive Coverage** - Detects reentrancy, overflow, access control issues, and more
- ⚡ **Fast Feedback** - Get results directly in your pull requests
- 📊 **Detailed Reports** - Rich job summaries with severity breakdown
- 🔧 **Configurable** - Control which severity levels fail your builds

## Quick Start

### 1. Get Your API Key

Sign up at [scaforge.io](https://scaforge.io) and generate an API key from the settings page.

### 2. Add the Secret

Go to your repository's **Settings → Secrets and variables → Actions → New repository secret**

- Name: `SCAFORGE_API_KEY`
- Value: Your API key

### 3. Create Workflow

Create `.github/workflows/security-audit.yml`:

```yaml
name: Smart Contract Security Audit

on:
  push:
    branches: [main, develop]
    paths:
      - '**.sol'
  pull_request:
    paths:
      - '**.sol'

jobs:
  audit:
    name: Security Audit
    runs-on: ubuntu-latest
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      
      - name: Run SCaForge Audit
        uses: femave/scaforge-audit-action@v1
        with:
          api-key: ${{ secrets.SCAFORGE_API_KEY }}
```

## Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `api-key` | Your SCaForge API key | ✅ Yes | - |
| `contracts-path` | Glob pattern for Solidity files | No | `contracts/**/*.sol` |
| `fail-on` | Severity threshold to fail the build | No | `high` |
| `api-url` | API URL (for self-hosted instances) | No | `https://api.scaforge.io` |

### Severity Levels

The `fail-on` input accepts one of the following values (in order of severity):

- `critical` - Only fail on critical findings
- `high` - Fail on high or critical findings (default)
- `medium` - Fail on medium, high, or critical findings
- `low` - Fail on any finding

## Outputs

| Output | Description |
|--------|-------------|
| `risk-score` | Overall risk score from 0-100 |
| `total-findings` | Total number of findings |
| `critical-count` | Number of critical findings |
| `high-count` | Number of high findings |
| `medium-count` | Number of medium findings |
| `low-count` | Number of low findings |
| `report-json` | Full audit report in JSON format |

### Using Outputs

```yaml
- name: Run SCaForge Audit
  id: audit
  uses: femave/scaforge-audit-action@v1
  with:
    api-key: ${{ secrets.SCAFORGE_API_KEY }}

- name: Check Results
  run: |
    echo "Risk Score: ${{ steps.audit.outputs.risk-score }}"
    echo "Total Findings: ${{ steps.audit.outputs.total-findings }}"
```

## Examples

### Audit All Solidity Files

```yaml
- uses: femave/scaforge-audit-action@v1
  with:
    api-key: ${{ secrets.SCAFORGE_API_KEY }}
    contracts-path: '**/*.sol'
```

### Strict Mode (Fail on Any Finding)

```yaml
- uses: femave/scaforge-audit-action@v1
  with:
    api-key: ${{ secrets.SCAFORGE_API_KEY }}
    fail-on: 'low'
```

### Lenient Mode (Only Fail on Critical)

```yaml
- uses: femave/scaforge-audit-action@v1
  with:
    api-key: ${{ secrets.SCAFORGE_API_KEY }}
    fail-on: 'critical'
```

### Custom Contract Path

```yaml
- uses: femave/scaforge-audit-action@v1
  with:
    api-key: ${{ secrets.SCAFORGE_API_KEY }}
    contracts-path: 'src/contracts/**/*.sol'
```

### Full Workflow with PR Comments

```yaml
name: Security Audit

on:
  pull_request:
    paths:
      - '**.sol'

jobs:
  audit:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Run SCaForge Audit
        id: audit
        uses: femave/scaforge-audit-action@v1
        with:
          api-key: ${{ secrets.SCAFORGE_API_KEY }}
      
      - name: Comment on PR
        if: always()
        uses: actions/github-script@v7
        with:
          script: |
            const riskScore = '${{ steps.audit.outputs.risk-score }}';
            const findings = '${{ steps.audit.outputs.total-findings }}';
            
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: `## 🛡️ Security Audit Results\n\n- **Risk Score:** ${riskScore}/100\n- **Total Findings:** ${findings}`
            });
```

## Job Summary

The action automatically creates a rich job summary with:

- ✅/⚠️ Pass/fail status
- 📊 Overview metrics (files scanned, findings, risk score)
- 🔴🟠🟡🔵⚪ Severity breakdown
- 📋 Top 10 findings with details

## Vulnerability Detection

SCaForge detects a wide range of vulnerabilities including:

- **Reentrancy** - Cross-function and cross-contract reentrancy
- **Integer Overflow/Underflow** - Arithmetic vulnerabilities
- **Access Control** - Missing or incorrect access modifiers
- **Front-Running** - MEV and sandwich attack vectors
- **Logic Errors** - Business logic vulnerabilities
- **Gas Optimization** - Inefficient patterns
- **And more...**

## Support

- 📖 [Documentation](https://docs.scaforge.io)
- 💬 [Discord Community](https://discord.gg/scaforge)
- 🐛 [Report Issues](https://github.com/femave/scaforge-audit-action/issues)
- ✉️ [Contact Support](mailto:support@scaforge.io)

## License

MIT License - see [LICENSE](LICENSE) for details.

---

<p align="center">
  <a href="https://scaforge.io">
    <strong>SCaForge</strong>
  </a>
  <br>
  AI-Powered Smart Contract Security
</p>
