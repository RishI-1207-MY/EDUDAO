#!/usr/bin/env tsx

/**
 * Helper script to update .env.local with deployed App IDs
 * Usage: npx tsx scripts/update-env.ts <governance_id> <reputation_id> <treasury_id> <marketplace_id>
 * Or: npx tsx scripts/update-env.ts (will prompt for IDs)
 */

import * as fs from 'fs';
import * as path from 'path';

const ENV_FILE = path.join(process.cwd(), '.env.local');
const ENV_EXAMPLE = path.join(process.cwd(), '.env.local.example');

interface AppIds {
  governance: number;
  reputation: number;
  treasury: number;
  marketplace: number;
}

function readEnvFile(): string {
  if (fs.existsSync(ENV_FILE)) {
    return fs.readFileSync(ENV_FILE, 'utf-8');
  } else if (fs.existsSync(ENV_EXAMPLE)) {
    return fs.readFileSync(ENV_EXAMPLE, 'utf-8');
  } else {
    // Create default template
    return `# Algorand Network Configuration
NEXT_PUBLIC_ALGOD_URL=https://testnet-api.algonode.cloud
NEXT_PUBLIC_ALGOD_TOKEN=
NEXT_PUBLIC_ALGOD_PORT=

# Smart Contract App IDs
NEXT_PUBLIC_GOVERNANCE_APP_ID=
NEXT_PUBLIC_REPUTATION_APP_ID=
NEXT_PUBLIC_TREASURY_APP_ID=
NEXT_PUBLIC_MARKETPLACE_APP_ID=

# Creator Configuration (for deployment only)
CREATOR_MNEMONIC=
`;
  }
}

function updateEnvFile(appIds: AppIds): void {
  let content = readEnvFile();
  
  // Update or add each App ID
  const updates = [
    { key: 'NEXT_PUBLIC_GOVERNANCE_APP_ID', value: appIds.governance },
    { key: 'NEXT_PUBLIC_REPUTATION_APP_ID', value: appIds.reputation },
    { key: 'NEXT_PUBLIC_TREASURY_APP_ID', value: appIds.treasury },
    { key: 'NEXT_PUBLIC_MARKETPLACE_APP_ID', value: appIds.marketplace },
  ];
  
  for (const { key, value } of updates) {
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(content)) {
      // Update existing line
      content = content.replace(regex, `${key}=${value}`);
    } else {
      // Add new line (try to add after a comment or at the end)
      const commentMatch = content.match(/# Smart Contract App IDs/);
      if (commentMatch) {
        const insertPos = content.indexOf('\n', commentMatch.index!) + 1;
        content = content.slice(0, insertPos) + `${key}=${value}\n` + content.slice(insertPos);
      } else {
        content += `\n${key}=${value}\n`;
      }
    }
  }
  
  fs.writeFileSync(ENV_FILE, content, 'utf-8');
  console.log(`✅ Updated ${ENV_FILE} with App IDs`);
}

async function promptForAppIds(): Promise<AppIds> {
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  const question = (query: string): Promise<string> => {
    return new Promise(resolve => rl.question(query, resolve));
  };
  
  console.log('Enter the App IDs for each contract:');
  
  const governance = parseInt(await question('Governance App ID: ')) || 0;
  const reputation = parseInt(await question('Reputation App ID: ')) || 0;
  const treasury = parseInt(await question('Treasury App ID: ')) || 0;
  const marketplace = parseInt(await question('Marketplace App ID: ')) || 0;
  
  rl.close();
  
  return { governance, reputation, treasury, marketplace };
}

async function main() {
  const args = process.argv.slice(2);
  
  let appIds: AppIds;
  
  if (args.length === 4) {
    // App IDs provided as arguments
    appIds = {
      governance: parseInt(args[0]) || 0,
      reputation: parseInt(args[1]) || 0,
      treasury: parseInt(args[2]) || 0,
      marketplace: parseInt(args[3]) || 0,
    };
  } else if (args.length === 0) {
    // Prompt for App IDs
    appIds = await promptForAppIds();
  } else {
    console.error('Usage: npx tsx scripts/update-env.ts [governance_id] [reputation_id] [treasury_id] [marketplace_id]');
    process.exit(1);
  }
  
  // Validate App IDs
  if (!appIds.governance || !appIds.reputation || !appIds.treasury || !appIds.marketplace) {
    console.error('❌ All App IDs must be provided and non-zero');
    process.exit(1);
  }
  
  updateEnvFile(appIds);
  
  console.log('\n📋 Updated App IDs:');
  console.log(`  Governance: ${appIds.governance}`);
  console.log(`  Reputation: ${appIds.reputation}`);
  console.log(`  Treasury: ${appIds.treasury}`);
  console.log(`  Marketplace: ${appIds.marketplace}`);
  console.log('\n✅ Done! Restart your development server to use the new App IDs.');
}

if (require.main === module) {
  main().catch(error => {
    console.error('Error:', error);
    process.exit(1);
  });
}

export { updateEnvFile, AppIds };

