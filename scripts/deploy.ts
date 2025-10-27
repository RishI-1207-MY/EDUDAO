#!/usr/bin/env tsx

import algosdk from "algosdk";
import { CONFIG } from "../src/lib/config";

// TEAL Code for all smart contracts
const GOVERNANCE_APPROVAL = `#pragma version 8
txn ApplicationID
int 0
==
bnz main_lbl
int 1
return
main_lbl:
txn OnCompletion
int NoOp
==
bnz noop_lbl
txn OnCompletion
int OptIn
==
bnz optin_lbl
int 0
return
optin_lbl:
int 1
return
noop_lbl:
txna ApplicationArgs 0
byte "create_proposal"
==
bnz create_proposal_lbl
txna ApplicationArgs 0
byte "vote"
==
bnz vote_lbl
txna ApplicationArgs 0
byte "close_proposal"
==
bnz close_proposal_lbl
int 0
return
create_proposal_lbl:
global GroupSize
int 1
==
assert
txn Sender
global CreatorAddress
==
assert
txna ApplicationArgs 1
store 0
txna ApplicationArgs 2
store 1
txna ApplicationArgs 3
btoi
store 2
global Round
load 2
+
store 3
load 0
load 1
load 2
load 3
int 0
int 0
int 0
box_put
int 1
return
vote_lbl:
global GroupSize
int 1
==
assert
txna ApplicationArgs 1
btoi
store 4
txna ApplicationArgs 2
btoi
store 5
load 4
box_len
int 0
==
bnz vote_error
load 4
box_get
assert
load 4
box_del
load 4
load 5
int 1
int 0
int 0
box_put
int 1
return
vote_error:
int 0
return
close_proposal_lbl:
global GroupSize
int 1
==
assert
txn Sender
global CreatorAddress
==
assert
txna ApplicationArgs 1
btoi
store 6
load 6
box_len
int 0
==
bnz close_error
load 6
box_get
assert
load 6
box_del
int 1
return
close_error:
int 0
return`;

const GOVERNANCE_CLEAR = "int 1\nreturn\n";

const REPUTATION_APPROVAL = `#pragma version 8
txn ApplicationID
int 0
==
bnz main_lbl
int 1
return
main_lbl:
txn OnCompletion
int NoOp
==
bnz noop_lbl
txn OnCompletion
int OptIn
==
bnz optin_lbl
int 0
return
optin_lbl:
int 1
return
noop_lbl:
txna ApplicationArgs 0
byte "award"
==
bnz award_lbl
int 0
return
award_lbl:
global GroupSize
int 1
==
assert
txn Sender
global CreatorAddress
==
assert
txna ApplicationArgs 1
btoi
store 0
txna Accounts 1
store 1
load 1
load 0
app_local_put
int 1
return`;

const REPUTATION_CLEAR = "int 1\nreturn\n";

const TREASURY_APPROVAL = `#pragma version 8
txn ApplicationID
int 0
==
bnz main_lbl
int 1
return
main_lbl:
txn OnCompletion
int NoOp
==
bnz noop_lbl
txn OnCompletion
int OptIn
==
bnz optin_lbl
int 0
return
optin_lbl:
int 1
return
noop_lbl:
txna ApplicationArgs 0
byte "propose_withdraw"
==
bnz propose_withdraw_lbl
txna ApplicationArgs 0
byte "approve_withdraw"
==
bnz approve_withdraw_lbl
int 0
return
propose_withdraw_lbl:
global GroupSize
int 1
==
assert
txna ApplicationArgs 1
btoi
store 0
txna Accounts 1
store 1
global Round
store 2
load 0
load 1
load 2
int 0
box_put
int 1
return
approve_withdraw_lbl:
global GroupSize
int 1
==
assert
txna ApplicationArgs 1
btoi
store 3
load 3
box_len
int 0
==
bnz approve_error
load 3
box_get
assert
load 3
box_del
int 1
return
approve_error:
int 0
return`;

const TREASURY_CLEAR = "int 1\nreturn\n";

const MARKETPLACE_APPROVAL = `#pragma version 8
txn ApplicationID
int 0
==
bnz main_lbl
int 1
return
main_lbl:
txn OnCompletion
int NoOp
==
bnz noop_lbl
txn OnCompletion
int OptIn
==
bnz optin_lbl
int 0
return
optin_lbl:
int 1
return
noop_lbl:
txna ApplicationArgs 0
byte "list_item"
==
bnz list_item_lbl
txna ApplicationArgs 0
byte "buy_item"
==
bnz buy_item_lbl
int 0
return
list_item_lbl:
global GroupSize
int 1
==
assert
txna ApplicationArgs 1
btoi
store 0
txna ApplicationArgs 2
btoi
store 1
load 0
load 1
txn Sender
box_put
int 1
return
buy_item_lbl:
global GroupSize
int 1
==
assert
txna ApplicationArgs 1
btoi
store 2
load 2
box_len
int 0
==
bnz buy_error
load 2
box_get
assert
load 2
box_del
int 1
return
buy_error:
int 0
return`;

const MARKETPLACE_CLEAR = "int 1\nreturn\n";

// Initialize Algorand client
const client = new algosdk.Algodv2(CONFIG.ALGOD_TOKEN, CONFIG.ALGOD_URL, CONFIG.ALGOD_PORT);

// Check if creator mnemonic is provided
if (!CONFIG.CREATOR_MNEMONIC) {
  console.error("❌ CREATOR_MNEMONIC environment variable is required");
  console.log("Please set your creator mnemonic in your .env.local file");
  process.exit(1);
}

const creator = algosdk.mnemonicToSecretKey(CONFIG.CREATOR_MNEMONIC);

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
    console.log(`${name.toUpperCase()}_APP_ID=${id}`);
  });
  
  console.log("\n📝 Next Steps:");
  console.log("1. Copy the app IDs above to your .env.local file");
  console.log("2. Set the environment variables in your frontend");
  console.log("3. Restart your development server");
  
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
