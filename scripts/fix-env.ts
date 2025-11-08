#!/usr/bin/env tsx

/**
 * Helper script to fix common .env.local issues
 * Usage: npx tsx scripts/fix-env.ts
 */

import * as fs from "fs";
import * as path from "path";

const ENV_FILE = path.join(process.cwd(), ".env.local");

function fixEnvFile() {
  if (!fs.existsSync(ENV_FILE)) {
    console.error("❌ .env.local file not found!");
    console.log("   Please create it first: cp .env.local.example .env.local");
    process.exit(1);
  }

  let content = fs.readFileSync(ENV_FILE, "utf-8");
  let modified = false;

  // Fix CREATOR_MNEMONIC - remove quotes if present
  const mnemonicMatch = content.match(/^CREATOR_MNEMONIC=(.+)$/m);
  if (mnemonicMatch) {
    let mnemonic = mnemonicMatch[1].trim();
    
    // Remove surrounding quotes
    if ((mnemonic.startsWith('"') && mnemonic.endsWith('"')) || 
        (mnemonic.startsWith("'") && mnemonic.endsWith("'"))) {
      mnemonic = mnemonic.slice(1, -1);
      modified = true;
      console.log("✅ Removed quotes from CREATOR_MNEMONIC");
    }
    
    // Check if it's still the placeholder
    if (mnemonic === "your_25_word_mnemonic_phrase_here" || mnemonic.includes("your_25_word")) {
      console.error("❌ CREATOR_MNEMONIC is still the placeholder value!");
      console.log("   Please set your actual 25-word mnemonic phrase");
      process.exit(1);
    }
    
    // Validate word count
    const words = mnemonic.split(/\s+/).filter(w => w.length > 0);
    if (words.length !== 25) {
      console.error(`❌ Invalid mnemonic! Expected 25 words, got ${words.length}`);
      console.log("   Please check your CREATOR_MNEMONIC");
      process.exit(1);
    }
    
    // Update the content
    content = content.replace(/^CREATOR_MNEMONIC=(.+)$/m, `CREATOR_MNEMONIC=${mnemonic}`);
  } else {
    console.error("❌ CREATOR_MNEMONIC not found in .env.local");
    process.exit(1);
  }

  // Remove trailing whitespace from lines
  const lines = content.split("\n");
  const cleanedLines = lines.map(line => line.trimEnd());
  if (lines.join("\n") !== cleanedLines.join("\n")) {
    content = cleanedLines.join("\n");
    modified = true;
    console.log("✅ Removed trailing whitespace");
  }

  // Write back if modified
  if (modified) {
    fs.writeFileSync(ENV_FILE, content, "utf-8");
    console.log("\n✅ Fixed .env.local file!");
    console.log("   You can now run: npm run deploy:contracts");
  } else {
    console.log("\n✅ .env.local file looks good!");
    console.log("   No fixes needed");
  }

  // Show current mnemonic (first 3 and last 3 words for security)
  const currentMnemonic = content.match(/^CREATOR_MNEMONIC=(.+)$/m)?.[1];
  if (currentMnemonic) {
    const words = currentMnemonic.split(/\s+/);
    if (words.length >= 6) {
      console.log(`\n📋 Mnemonic preview: ${words.slice(0, 3).join(" ")} ... ${words.slice(-3).join(" ")}`);
      console.log(`   Total words: ${words.length}`);
    }
  }
}

if (require.main === module) {
  fixEnvFile();
}

export { fixEnvFile };

