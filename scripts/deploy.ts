#!/usr/bin/env tsx
import path from "path";
import * as dotenv from "dotenv";
import * as fs from "fs";

// Load environment BEFORE importing CONFIG
const envPath = path.resolve(process.cwd(), ".env.local");

// Check if .env.local exists
if (!fs.existsSync(envPath)) {
  console.error("❌ .env.local file not found!");
  console.log(`   Expected location: ${envPath}`);
  console.log("\n📝 Please create .env.local file:");
  console.log("   1. Copy .env.local.example: cp .env.local.example .env.local");
  console.log("   2. Add your CREATOR_MNEMONIC to the file");
  console.log("   3. Run this script again");
  process.exit(1);
}

// Load environment variables
const result = dotenv.config({ path: envPath });

if (result.error) {
  console.error("❌ Error loading .env.local:", result.error);
  process.exit(1);
}

// Get and clean CREATOR_MNEMONIC
let creatorMnemonic = process.env.CREATOR_MNEMONIC;

// Remove surrounding quotes if present
if (creatorMnemonic) {
  creatorMnemonic = creatorMnemonic.trim();
  if ((creatorMnemonic.startsWith('"') && creatorMnemonic.endsWith('"')) || 
      (creatorMnemonic.startsWith("'") && creatorMnemonic.endsWith("'"))) {
    creatorMnemonic = creatorMnemonic.slice(1, -1).trim();
    console.log("⚠️  Removed quotes from CREATOR_MNEMONIC");
  }
}

// Verify CREATOR_MNEMONIC is loaded
if (!creatorMnemonic || creatorMnemonic === "" || creatorMnemonic === "your_25_word_mnemonic_phrase_here") {
  console.error("❌ CREATOR_MNEMONIC is not set or is still the placeholder value!");
  console.log("\n📝 Please set your CREATOR_MNEMONIC in .env.local:");
  console.log("   1. Open .env.local file");
  console.log("   2. Replace 'your_25_word_mnemonic_phrase_here' with your actual 25-word mnemonic");
  console.log("   3. Make sure there are NO quotes around the mnemonic");
  console.log("   4. Run this script again");
  console.log("\n   Or run the fix script: npx tsx scripts/fix-env.ts");
  console.log(`\n   Current value: ${process.env.CREATOR_MNEMONIC ? 'SET (but might be placeholder or have quotes)' : 'NOT SET'}`);
  process.exit(1);
}

// Update process.env with cleaned value
process.env.CREATOR_MNEMONIC = creatorMnemonic;

import algosdk from "algosdk";
import { CONFIG } from "../src/lib/config";
import {
  GOVERNANCE_APPROVAL,
  GOVERNANCE_CLEAR,
  REPUTATION_APPROVAL,
  REPUTATION_CLEAR,
  TREASURY_APPROVAL,
  TREASURY_CLEAR,
  MARKETPLACE_APPROVAL,
  MARKETPLACE_CLEAR,
} from "./teal-contracts";

// Initialize Algorand client
const client = new algosdk.Algodv2(CONFIG.ALGOD_TOKEN, CONFIG.ALGOD_URL, CONFIG.ALGOD_PORT);

// Use the cleaned mnemonic (we already cleaned it from process.env above)
// Fallback to CONFIG if somehow process.env doesn't have it
let mnemonicToUse = creatorMnemonic;
if (!mnemonicToUse && CONFIG.CREATOR_MNEMONIC) {
  mnemonicToUse = CONFIG.CREATOR_MNEMONIC.replace(/^["']|["']$/g, '').trim();
}

// Validate mnemonic format (should be 25 words)
const mnemonicWords = mnemonicToUse.split(/\s+/).filter(w => w.length > 0);
if (mnemonicWords.length !== 25) {
  console.error(`❌ Invalid mnemonic format! Expected 25 words, got ${mnemonicWords.length}`);
  console.log("   Please check your CREATOR_MNEMONIC in .env.local");
  console.log(`   Words found: ${mnemonicWords.length}`);
  console.log("\n   Run the fix script: npx tsx scripts/fix-env.ts");
  process.exit(1);
}

let creator;
try {
  creator = algosdk.mnemonicToSecretKey(mnemonicToUse);
  console.log(`✅ Mnemonic loaded successfully`);
  console.log(`📍 Creator address: ${creator.addr}`);
} catch (error: any) {
  console.error("❌ Invalid mnemonic phrase!");
  console.error(`   Error: ${error.message}`);
  console.log("\n📝 Please check your CREATOR_MNEMONIC in .env.local:");
  console.log("   1. Make sure it's exactly 25 words");
  console.log("   2. Make sure there are no extra quotes or characters");
  console.log("   3. Make sure words are separated by single spaces");
  console.log("\n   Run the fix script: npx tsx scripts/fix-env.ts");
  process.exit(1);
}

async function compileSource(src: string): Promise<Uint8Array> {
  try {
    const resp = await client.compile(src).do();
    return new Uint8Array(Buffer.from(resp.result, "base64"));
  } catch (error) {
    console.error("❌ Failed to compile TEAL:", error);
    throw error;
  }
}

async function waitForConfirmation(txId: string): Promise<any> {
  const status = await client.status().do();
  let lastRound = status.lastRound;
  
  while (true) {
    const pending = await client.pendingTransactionInformation(txId).do();
    if (pending.confirmedRound && pending.confirmedRound > 0) {
      return pending;
    }
    lastRound++;
    await client.statusAfterBlock(lastRound).do();
  }
}

async function createApp(
  approvalSrc: string, 
  clearSrc: string, 
  gints = 4, 
  gbytes = 8, 
  lints = 2, 
  lbytes = 4
): Promise<number> {
  try {
    console.log("📝 Compiling smart contract...");
    const approval = await compileSource(approvalSrc);
    const clear = await compileSource(clearSrc);
    
    console.log("🔧 Creating application transaction...");
    const params = await client.getTransactionParams().do();
    const txn = algosdk.makeApplicationCreateTxnFromObject({
      sender: creator.addr,
      suggestedParams: params,
      onComplete: algosdk.OnApplicationComplete.NoOpOC,
      approvalProgram: approval,
      clearProgram: clear,
      numGlobalInts: gints,
      numGlobalByteSlices: gbytes,
      numLocalInts: lints,
      numLocalByteSlices: lbytes,
    });
    
    console.log("✍️ Signing transaction...");
    const signed = txn.signTxn(creator.sk);
    
    console.log("📤 Submitting transaction...");
    const result = await client.sendRawTransaction(signed).do();
    const txId = result.txid;
    
    console.log("⏳ Waiting for confirmation...");
    const confirmed = await waitForConfirmation(txId);
    
    const appId = confirmed.applicationIndex;
    console.log(`✅ Application created with ID: ${appId}`);
    return appId;
  } catch (error) {
    console.error("❌ Failed to create application:", error);
    throw error;
  }
}

async function deployAll(): Promise<Record<string, number>> {
  console.log("🚀 Starting smart contract deployment...");
  console.log(`📍 Creator address: ${creator.addr}`);
  console.log(`🌐 Network: ${CONFIG.ALGOD_URL}`);
  
  const apps = [
    { 
      name: "governance", 
      approval: GOVERNANCE_APPROVAL, 
      clear: GOVERNANCE_CLEAR, 
      gints: 4, 
      gbytes: 8, 
      lints: 2, 
      lbytes: 4 
    },
    { 
      name: "reputation", 
      approval: REPUTATION_APPROVAL, 
      clear: REPUTATION_CLEAR, 
      gints: 2, 
      gbytes: 4, 
      lints: 1, 
      lbytes: 2 
    },
    { 
      name: "treasury", 
      approval: TREASURY_APPROVAL, 
      clear: TREASURY_CLEAR, 
      gints: 4, 
      gbytes: 8, 
      lints: 2, 
      lbytes: 4 
    },
    { 
      name: "marketplace", 
      approval: MARKETPLACE_APPROVAL, 
      clear: MARKETPLACE_CLEAR, 
      gints: 3, 
      gbytes: 8, 
      lints: 1, 
      lbytes: 4 
    },
  ];
  
  const deployed: Record<string, number> = {};
  
  for (const app of apps) {
    console.log(`\n📦 Deploying ${app.name} contract...`);
    try {
      const id = await createApp(
        app.approval, 
        app.clear, 
        app.gints, 
        app.gbytes, 
        app.lints, 
        app.lbytes
      );
      deployed[app.name] = id;
      console.log(`✅ ${app.name} deployed successfully with ID: ${id}`);
    } catch (error) {
      console.error(`❌ Failed to deploy ${app.name}:`, error);
      throw error;
    }
  }
  
  console.log("\n🎉 All smart contracts deployed successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log("====================");
  Object.entries(deployed).forEach(([name, id]) => {
    console.log(`  ${name.charAt(0).toUpperCase() + name.slice(1)}: ${id}`);
  });
  
  console.log("\n📝 Environment Variables:");
  console.log("====================");
  console.log(`NEXT_PUBLIC_GOVERNANCE_APP_ID=${deployed.governance}`);
  console.log(`NEXT_PUBLIC_REPUTATION_APP_ID=${deployed.reputation}`);
  console.log(`NEXT_PUBLIC_TREASURY_APP_ID=${deployed.treasury}`);
  console.log(`NEXT_PUBLIC_MARKETPLACE_APP_ID=${deployed.marketplace}`);
  
  // Try to update .env.local automatically
  try {
    const { updateEnvFile } = require('./update-env');
    updateEnvFile({
      governance: deployed.governance,
      reputation: deployed.reputation,
      treasury: deployed.treasury,
      marketplace: deployed.marketplace,
    });
    console.log("\n✅ Automatically updated .env.local file!");
  } catch (error) {
    console.log("\n⚠️  Could not automatically update .env.local");
    console.log("   Please manually copy the App IDs above to your .env.local file");
  }
  
  console.log("\n📝 Next Steps:");
  console.log("1. Verify App IDs are set in .env.local");
  console.log("2. Restart your development server (npm run dev)");
  console.log("3. Test the integration by connecting your wallet");
  
  return deployed;
}

// Run deployment if this script is executed directly
if (require.main === module) {
  deployAll()
    .then(() => {
      console.log("\n✨ Deployment completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("\n💥 Deployment failed:", error);
      process.exit(1);
    });
}

export { deployAll, createApp };
