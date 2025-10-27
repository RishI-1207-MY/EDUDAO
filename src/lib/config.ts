// Smart Contract Configuration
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
