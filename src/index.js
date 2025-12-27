const core = require('@actions/core');
const github = require('@actions/github');
const { glob } = require('glob');
const fs = require('fs');
const path = require('path');

/**
 * SCaForge GitHub Action
 * 
 * Runs security audits on Solidity smart contracts using SCaForge API.
 * Designed to integrate into CI/CD pipelines for automated security checks.
 */

async function run() {
  try {
    // Get inputs
    const apiKey = core.getInput('api-key', { required: true });
    const contractsPath = core.getInput('contracts-path') || 'contracts/**/*.sol';
    const failOn = core.getInput('fail-on') || 'high';
    const apiUrl = core.getInput('api-url') || 'https://api.scaforge.io';

    // Validate API key is present
    if (!apiKey || apiKey.trim() === '') {
      core.setFailed(`❌ API key is missing or empty. Please set the SCAFORGE_API_KEY secret in your repository settings.
      
Go to: Repository Settings → Secrets and variables → Actions → New repository secret
Name: SCAFORGE_API_KEY
Value: Your SCaForge API key (generate one at https://scaforge.io/settings → API Keys tab)`);
      return;
    }

    core.info(`🔍 SCaForge Smart Contract Audit`);
    core.info(`📁 Scanning: ${contractsPath}`);
    core.info(`⚠️  Fail on: ${failOn} severity or above`);
    core.info(`🔑 API Key: ${apiKey.substring(0, 8)}...`);

    // Find all Solidity files
    const files = await glob(contractsPath, { 
      ignore: ['**/node_modules/**'],
      absolute: true 
    });

    if (files.length === 0) {
      core.warning(`No Solidity files found matching pattern: ${contractsPath}`);
      return;
    }

    core.info(`📄 Found ${files.length} Solidity file(s)`);

    // Aggregate results
    const allFindings = [];
    const findingsBySeverity = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      informational: 0,
    };
    const reports = [];
    let totalRiskScore = 0;
    let shouldFail = false;

    // Audit each file
    for (const file of files) {
      const fileName = path.basename(file);
      const contractName = fileName.replace('.sol', '');
      const sourceCode = fs.readFileSync(file, 'utf8');

      core.info(`\n📋 Auditing: ${fileName}`);

      try {
        const response = await fetch(`${apiUrl}/api/audits/inline`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': apiKey,
          },
          body: JSON.stringify({
            sourceCode,
            contractName,
            fileName,
            failOn,
          }),
        });

        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new Error(error.error?.message || `API returned ${response.status}`);
        }

        const result = await response.json();
        
        if (!result.success) {
          throw new Error(result.error?.message || 'Audit failed');
        }

        const { data, pipeline } = result;
        reports.push({ file: fileName, ...data });
        
        // Aggregate findings
        if (data.findings) {
          allFindings.push(...data.findings.map(f => ({ ...f, file: fileName })));
        }
        
        // Aggregate severity counts
        if (data.findingsBySeverity) {
          for (const [sev, count] of Object.entries(data.findingsBySeverity)) {
            if (findingsBySeverity[sev] !== undefined) {
              findingsBySeverity[sev] += count;
            }
          }
        }

        // Track risk score
        if (data.riskScore) {
          totalRiskScore = Math.max(totalRiskScore, data.riskScore);
        }

        // Check if should fail
        if (pipeline?.shouldFail) {
          shouldFail = true;
        }

        // Log results for this file
        core.info(`   ✅ Risk Score: ${data.riskScore || 0}`);
        core.info(`   📊 Findings: ${data.findings?.length || 0}`);
        
        if (data.findingsBySeverity) {
          const counts = Object.entries(data.findingsBySeverity)
            .filter(([, v]) => v > 0)
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ');
          if (counts) {
            core.info(`   ⚡ By Severity: ${counts}`);
          }
        }

      } catch (error) {
        core.error(`   ❌ Failed to audit ${fileName}: ${error.message}`);
        shouldFail = true;
      }
    }

    // Set outputs
    core.setOutput('risk-score', totalRiskScore);
    core.setOutput('total-findings', allFindings.length);
    core.setOutput('critical-count', findingsBySeverity.critical);
    core.setOutput('high-count', findingsBySeverity.high);
    core.setOutput('medium-count', findingsBySeverity.medium);
    core.setOutput('low-count', findingsBySeverity.low);
    core.setOutput('report-json', JSON.stringify(reports));

    // Summary
    core.info('\n═══════════════════════════════════════════');
    core.info('📊 AUDIT SUMMARY');
    core.info('═══════════════════════════════════════════');
    core.info(`Files scanned: ${files.length}`);
    core.info(`Total findings: ${allFindings.length}`);
    core.info(`Risk score: ${totalRiskScore}`);
    core.info('');
    core.info('Findings by severity:');
    core.info(`  🔴 Critical: ${findingsBySeverity.critical}`);
    core.info(`  🟠 High: ${findingsBySeverity.high}`);
    core.info(`  🟡 Medium: ${findingsBySeverity.medium}`);
    core.info(`  🔵 Low: ${findingsBySeverity.low}`);
    core.info(`  ⚪ Informational: ${findingsBySeverity.informational}`);
    core.info('═══════════════════════════════════════════');

    // Create job summary
    await createJobSummary(files, allFindings, findingsBySeverity, totalRiskScore, failOn, shouldFail);

    // Fail the action if needed
    if (shouldFail) {
      core.setFailed(`Security audit failed: Found findings at or above "${failOn}" severity threshold`);
    } else {
      core.info('\n✅ Security audit passed!');
    }

  } catch (error) {
    core.setFailed(`Action failed: ${error.message}`);
  }
}

/**
 * Create a GitHub Actions job summary with markdown tables
 */
async function createJobSummary(files, findings, bySeverity, riskScore, failOn, failed) {
  const summary = core.summary
    .addHeading('🛡️ SCaForge Security Audit Results')
    .addRaw(failed 
      ? `> ⚠️ **FAILED**: Found findings at or above "${failOn}" severity\n\n`
      : `> ✅ **PASSED**: No findings at or above "${failOn}" severity\n\n`
    );

  // Overview table
  summary.addHeading('Overview', 2);
  summary.addTable([
    [{ data: 'Metric', header: true }, { data: 'Value', header: true }],
    ['Files Scanned', String(files.length)],
    ['Total Findings', String(findings.length)],
    ['Risk Score', `${riskScore}/100`],
    ['Fail Threshold', failOn],
  ]);

  // Severity breakdown
  summary.addHeading('Findings by Severity', 2);
  summary.addTable([
    [{ data: 'Severity', header: true }, { data: 'Count', header: true }],
    ['🔴 Critical', String(bySeverity.critical)],
    ['🟠 High', String(bySeverity.high)],
    ['🟡 Medium', String(bySeverity.medium)],
    ['🔵 Low', String(bySeverity.low)],
    ['⚪ Informational', String(bySeverity.informational)],
  ]);

  // Top findings (if any)
  if (findings.length > 0) {
    summary.addHeading('Top Findings', 2);
    
    // Show up to 10 most severe findings
    const priorityOrder = ['critical', 'high', 'medium', 'low', 'informational'];
    const topFindings = [...findings]
      .sort((a, b) => {
        const aIdx = priorityOrder.indexOf(a.severity?.toLowerCase());
        const bIdx = priorityOrder.indexOf(b.severity?.toLowerCase());
        return aIdx - bIdx;
      })
      .slice(0, 10);

    const findingsRows = topFindings.map(f => [
      getSeverityEmoji(f.severity) + ' ' + (f.severity || 'Unknown'),
      f.title || f.name || 'Finding',
      f.file || '-',
    ]);

    summary.addTable([
      [{ data: 'Severity', header: true }, { data: 'Title', header: true }, { data: 'File', header: true }],
      ...findingsRows,
    ]);

    if (findings.length > 10) {
      summary.addRaw(`\n*... and ${findings.length - 10} more findings*\n`);
    }
  }

  summary.addRaw('\n---\n*Powered by [SCaForge](https://scaforge.io) - AI-Powered Smart Contract Security*');
  
  await summary.write();
}

function getSeverityEmoji(severity) {
  switch (severity?.toLowerCase()) {
    case 'critical': return '🔴';
    case 'high': return '🟠';
    case 'medium': return '🟡';
    case 'low': return '🔵';
    default: return '⚪';
  }
}

module.exports = { run };

run();
