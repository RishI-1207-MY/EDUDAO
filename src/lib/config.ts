// Smart Contract Configuration
// Note: dotenv should be loaded by the calling script (deploy.ts) or Next.js automatically
// Only load if not already loaded (for scripts that don't use Next.js env loading)
if (typeof window === "undefined" && !process.env.NEXT_PUBLIC_ALGOD_URL && !process.env.CREATOR_MNEMONIC) {
  try {
    const dotenv = require("dotenv");
    const path = require("path");
    dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
  } catch (e) {
    // dotenv not available or already loaded
  }
}

export const CONFIG = {
  // Algorand Network Configuration
  ALGOD_URL: process.env.NEXT_PUBLIC_ALGOD_URL || "https://testnet-api.algonode.cloud",
  ALGOD_TOKEN: process.env.NEXT_PUBLIC_ALGOD_TOKEN || "",
  ALGOD_PORT: process.env.NEXT_PUBLIC_ALGOD_PORT || "",

  // Smart Contract App IDs
  GOVERNANCE_APP_ID: process.env.NEXT_PUBLIC_GOVERNANCE_APP_ID ? 
    Number(process.env.NEXT_PUBLIC_GOVERNANCE_APP_ID) : 0,
  REPUTATION_APP_ID: process.env.NEXT_PUBLIC_REPUTATION_APP_ID ? 
    Number(process.env.NEXT_PUBLIC_REPUTATION_APP_ID) : 0,
  TREASURY_APP_ID: process.env.NEXT_PUBLIC_TREASURY_APP_ID ? 
    Number(process.env.NEXT_PUBLIC_TREASURY_APP_ID) : 0,
  MARKETPLACE_APP_ID: process.env.NEXT_PUBLIC_MARKETPLACE_APP_ID ? 
    Number(process.env.NEXT_PUBLIC_MARKETPLACE_APP_ID) : 0,

  // Creator Configuration (for deployment)
  CREATOR_MNEMONIC: process.env.CREATOR_MNEMONIC || "",
} as const;

// Validation function to check if all required config is set
export function validateConfig(): { isValid: boolean; missing: string[] } {
  const missing: string[] = [];
  
  if (!CONFIG.GOVERNANCE_APP_ID) missing.push("NEXT_PUBLIC_GOVERNANCE_APP_ID");
  if (!CONFIG.REPUTATION_APP_ID) missing.push("NEXT_PUBLIC_REPUTATION_APP_ID");
  if (!CONFIG.TREASURY_APP_ID) missing.push("NEXT_PUBLIC_TREASURY_APP_ID");
  if (!CONFIG.MARKETPLACE_APP_ID) missing.push("NEXT_PUBLIC_MARKETPLACE_APP_ID");
  
  return {
    isValid: missing.length === 0,
    missing
  };
}
