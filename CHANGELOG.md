# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2024-12-27

### Added

- Initial release of SCaForge Smart Contract Audit Action
- AI-powered security analysis for Solidity smart contracts
- Configurable severity thresholds (`fail-on` input)
- Glob pattern support for contract paths
- Rich GitHub Actions job summaries with severity breakdown
- Multiple output variables for integration with other actions
- Support for self-hosted API instances

### Features

- Detects common vulnerabilities:
  - Reentrancy attacks
  - Integer overflow/underflow
  - Access control issues
  - Front-running vulnerabilities
  - Logic errors
  - Gas optimization issues

[Unreleased]: https://github.com/femave/scaforge-audit-action/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/femave/scaforge-audit-action/releases/tag/v1.0.0
