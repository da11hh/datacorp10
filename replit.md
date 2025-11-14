# Nexus Compliance Platform

## Overview
The Nexus Compliance Platform is a multi-tenant system designed for efficient querying of judicial processes via the Bigdatacorp API. Its core purpose is to significantly reduce operational costs (up to 60%) through intelligent caching, ensure robust data security using Row Level Security (RLS), and automate legal risk analysis for approving leads and resellers. The platform aims to provide a streamlined, secure, and cost-effective solution for compliance checks.

## User Preferences
I want iterative development, with explanations provided in a simple language. Before making any major changes, ask me for confirmation.

## System Architecture

### UI/UX Decisions
The frontend is built with React 18, TypeScript, Vite, TailwindCSS, and shadcn/ui, focusing on a modern, responsive user experience with reusable components for Dashboard and History pages.

### Technical Implementations
- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS + shadcn/ui.
- **Backend**: Node.js + Express + TypeScript.
- **Database**: PostgreSQL (Neon/Supabase MESTRE) managed with Drizzle ORM, chosen for its production-readiness, auto-scaling, RLS, and monitoring capabilities in a multi-tenant environment.
- **Deployment**: Replit Autoscale for cost-effective, stateless deployment.
- **Data Protection**: CPF data is never stored in plain text. SHA-256 hashing is used for cache lookups, and AES-256 encryption is applied for CPF data during auditing. RLS is implemented for strict tenant isolation.
- **Intelligent Caching**: A unified cache for CPF queries reduces costs by serving subsequent queries for the same CPF within 30 days from the cache.
- **Risk Analysis Algorithm**: Automatically calculates a risk score (0.00 - 10.00) based on judicial factors, leading to automated classification (approved, rejected, manual_review).
- **Bigdatacorp Client**: Features retry mechanisms and rate limiting (2 requests/second) for reliable API interaction.

### Feature Specifications
- **API Endpoints**: Provides endpoints for compliance checks, aggregated statistics, historical queries, and health checks.
- **Database Schema**: Key tables include `tenants_registry` for multi-tenant management, `datacorp_checks` for cached CPF queries, and `compliance_audit_log` for tracking user actions.
- **Automated Classification Rules**: Defines clear rules for assigning statuses based on risk scores and specific legal criteria.

## External Dependencies
- **Bigdatacorp API**: For querying judicial processes.
- **PostgreSQL (Neon/Supabase)**: The primary database solution, with Supabase MESTRE specifically for production multi-tenant environments.
- **Drizzle ORM**: For object-relational mapping with PostgreSQL.

## Development Setup (Completed - November 14, 2025)
- **Environment**: Replit with Nix package management
- **Node.js**: Version 20.x with TypeScript 5.6.3
- **Frontend Server**: Running on port 5000 (0.0.0.0) via Vite dev server
- **Backend Server**: Express server integrated with Vite (same port 5000 in development)
- **Database**: PostgreSQL provisioned via Replit, schema pushed successfully
- **Deployment**: Configured for Replit Autoscale (stateless deployment)
- **Build Command**: `npm run build` (Vite + esbuild)
- **Start Command**: `npm start` (runs compiled production build)

## Recent Changes
- **November 14, 2025**: GitHub Import to Replit Setup Completed
  - Installed all npm dependencies (524 packages)
  - Created `.gitignore` file for Node.js project
  - Configured Vite dev server with `allowedHosts: true` for Replit proxy compatibility
  - Database schema pushed to PostgreSQL successfully using `drizzle-kit push`
  - Development workflow configured and running on port 5000 (webview)
  - Deployment configuration set for autoscale with build and run commands
  - Application verified running successfully with demo tenant initialized
  - Frontend accessible via Replit's webview proxy