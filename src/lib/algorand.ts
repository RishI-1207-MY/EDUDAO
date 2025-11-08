import algosdk, { Algodv2 } from "algosdk";
import { PeraWalletConnect } from "@perawallet/connect";
import { CONFIG } from "./config";
import { EduDAOContracts, createEduDAOContracts } from "./contracts";

export type Network = "mainnet" | "testnet" | "betanet" | "local";

type AppCallArg = Uint8Array | string | number | bigint;

type AppCallArgs = AppCallArg[];

// Types for smart contract data
export interface Proposal {
  id: number;
  title: string;
  description: string;
  duration: number;
  endTime: number;
  votes: {
    for: number;
    against: number;
    abstain: number;
  };
  status: 'active' | 'closed' | 'pending';
}

export interface TreasuryRequest {
  id: number;
  amount: number;
  toAddress: string;
  timestamp: number;
  status: 'pending' | 'approved' | 'completed';
}

export interface MarketplaceItem {
  asaId: number;
  price: number;
  seller: string;
  status: 'listed' | 'sold';
}

export interface ReputationData {
  address: string;
  points: number;
}

const pera = typeof window !== "undefined" ? new PeraWalletConnect() : null;

export function getAlgod(): Algodv2 {
  return new algosdk.Algodv2(CONFIG.ALGOD_TOKEN, CONFIG.ALGOD_URL, CONFIG.ALGOD_PORT);
}

export function getContracts(): EduDAOContracts {
  const algod = getAlgod();
  const sender = getActiveAddress();
  if (!sender) throw new Error("No connected wallet");
  return createEduDAOContracts(algod, sender);
}

export async function connectWallet(): Promise<string[]> {
	if (!pera) return [];
	const accounts = await pera.connect();
	return accounts;
}

export async function disconnectWallet(): Promise<void> {
	if (!pera) return;
	await pera.disconnect();
}

export function getActiveAddress(): string | null {
  if (typeof window === "undefined") return null;
  
  try {
    const stored = localStorage.getItem("peraWallet.ConnectedAccounts");
    if (!stored) return null;
    const accounts = JSON.parse(stored) as string[];
    return accounts?.[0] ?? null;
  } catch (error) {
    console.error("Failed to get active address:", error);
    return null;
  }
}

export function isWalletConnected(): boolean {
  return getActiveAddress() !== null;
}

function encodeArg(arg: AppCallArg): Uint8Array {
	if (arg instanceof Uint8Array) return arg;
	if (typeof arg === "string") return new TextEncoder().encode(arg);
	if (typeof arg === "number") return algosdk.encodeUint64(arg);
	return algosdk.encodeUint64(Number(arg));
}

function concatBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
	const out = new Uint8Array(a.length + b.length);
	out.set(a, 0);
	out.set(b, a.length);
	return out;
}

function textBytes(s: string): Uint8Array {
	return new TextEncoder().encode(s);
}

export async function callApp(opts: {
	appId: number;
	method: string;
	args?: AppCallArgs;
	accounts?: string[];
	boxes?: { appIndex?: number; name: Uint8Array }[];
	onComplete?: algosdk.OnApplicationComplete;
}): Promise<string> {
	const algod = getAlgod();
	const sender = getActiveAddress();
	if (!sender) throw new Error("No connected wallet");

	const sp = await algod.getTransactionParams().do();
	const appArgs: Uint8Array[] = [new TextEncoder().encode(opts.method), ...(opts.args?.map(encodeArg) ?? [])];

	const txn = algosdk.makeApplicationNoOpTxnFromObject({
		sender,
		appIndex: opts.appId,
		appArgs,
		accounts: opts.accounts,
		foreignApps: opts.boxes?.map(b => b.appIndex).filter(Boolean) as number[] | undefined,
		boxes: opts.boxes?.map(b => ({
			appIndex: b.appIndex || opts.appId,
			name: b.name
		})) as any,
		suggestedParams: sp,
	});

	const txId = txn.txID().toString();

	if (!pera) throw new Error("Wallet not available in this environment");
	
	// Convert transaction to the format Pera Wallet expects
	// Pera Wallet expects base64-encoded transaction bytes
	const encodedTxn = algosdk.encodeUnsignedTransaction(txn);
	const txnToSign = {
		txn: Buffer.from(encodedTxn).toString("base64"),
	};

	try {
		// Pera Wallet signTransaction expects an array of transaction groups
		// Each group is an array of transactions
		const signedTxns = await pera.signTransaction([[txnToSign]]);
		
		if (!signedTxns || signedTxns.length === 0 || !signedTxns[0] || signedTxns[0].length === 0) {
			throw new Error("Transaction signing was cancelled or failed");
		}
		
		// Extract the signed transaction from the response
		const signedTxn = signedTxns[0][0];
		const blob = typeof signedTxn === 'string' 
			? Buffer.from(signedTxn, 'base64')
			: Buffer.isBuffer(signedTxn)
			? signedTxn
			: new Uint8Array(signedTxn);
		
		await algod.sendRawTransaction(blob).do();
		await algosdk.waitForConfirmation(algod, txId, 4);
		return txId;
	} catch (error: any) {
		console.error("Transaction error:", error);
		if (error?.message?.includes("rejected") || error?.message?.includes("User rejected") || error?.message?.includes("cancelled")) {
			throw new Error("Transaction was rejected by user");
		}
		throw new Error(`Transaction failed: ${error?.message || String(error)}`);
	}
}

export async function getAppGlobalState(appId: number): Promise<Record<string, number | string>> {
	const algod = getAlgod();
	const app = await algod.getApplicationByID(appId).do();
	const stateArr = (app.params?.globalState ?? []) as Array<any>;
	const state: Record<string, number | string> = {};
	for (const kv of stateArr) {
		const key = Buffer.from(kv.key, "base64").toString("utf8");
		if (kv.value.type === 1) {
			// bytes
			state[key] = Buffer.from(kv.value.bytes, "base64").toString("utf8");
		} else {
			state[key] = Number(kv.value.uint);
		}
	}
	return state;
}

// Governance
export async function createProposal(appId: number, title: string, desc: string, durationSeconds: number): Promise<string> {
	// Try to get proposal count from global state, but if it doesn't exist, 
	// we'll need to find the next available ID by checking existing boxes
	let nextId = 1;
	try {
		const state = await getAppGlobalState(appId);
		const current = Number(state["proposal_count"] || 0);
		if (current > 0) {
			nextId = current + 1;
		} else {
			// If no count in state, try to find max ID from existing proposals
			// For now, we'll start from 1 and let the contract handle it
			// In production, you'd want to track this in global state or iterate boxes
			nextId = 1;
		}
	} catch (error) {
		// If we can't read state, start from 1
		nextId = 1;
	}
	
	const boxName = concatBytes(textBytes("prop_"), algosdk.encodeUint64(nextId));
	return callApp({
		appId,
		method: "create_proposal",
		args: [title, desc, durationSeconds],
		boxes: [{ appIndex: appId, name: boxName }],
	});
}

export async function vote(appId: number, proposalId: number, value: number): Promise<string> {
	const boxName = concatBytes(textBytes("prop_"), algosdk.encodeUint64(proposalId));
	return callApp({
		appId,
		method: "vote",
		args: [proposalId, value],
		boxes: [{ appIndex: appId, name: boxName }],
	});
}

export function getGovernanceAppId(): number {
	if (!CONFIG.GOVERNANCE_APP_ID) throw new Error("NEXT_PUBLIC_GOVERNANCE_APP_ID not set");
	return CONFIG.GOVERNANCE_APP_ID;
}

// Reputation
export async function awardReputation(appId: number, targetAddress: string, points: number): Promise<string> {
	// No boxes used in reputation contract
	return callApp({
		appId,
		method: "award",
		args: [points],
		accounts: [targetAddress],
	});
}

export function getReputationAppId(): number {
	if (!CONFIG.REPUTATION_APP_ID) throw new Error("NEXT_PUBLIC_REPUTATION_APP_ID not set");
	return CONFIG.REPUTATION_APP_ID;
}

// Treasury
export async function proposeWithdraw(appId: number, amount: number, toAddress: string): Promise<string> {
	// Try to get request count from global state, but if it doesn't exist, start from 1
	let nextId = 1;
	try {
		const state = await getAppGlobalState(appId);
		const current = Number(state["withdraw_count"] || 0);
		if (current > 0) {
			nextId = current + 1;
		}
	} catch (error) {
		// If we can't read state, start from 1
		nextId = 1;
	}
	
	const boxName = concatBytes(textBytes("wd_"), algosdk.encodeUint64(nextId));
	return callApp({
		appId,
		method: "propose_withdraw",
		args: [amount],
		accounts: [toAddress],
		boxes: [{ appIndex: appId, name: boxName }],
	});
}

export async function approveWithdraw(appId: number, requestId: number): Promise<string> {
	const boxName = concatBytes(textBytes("wd_"), algosdk.encodeUint64(requestId));
	return callApp({
		appId,
		method: "approve_withdraw",
		args: [requestId],
		boxes: [{ appIndex: appId, name: boxName }],
	});
}

export function getTreasuryAppId(): number {
	if (!CONFIG.TREASURY_APP_ID) throw new Error("NEXT_PUBLIC_TREASURY_APP_ID not set");
	return CONFIG.TREASURY_APP_ID;
}

// Marketplace
export async function listItem(appId: number, asaId: number, price: number): Promise<string> {
	const boxName = concatBytes(textBytes("item_"), algosdk.encodeUint64(asaId));
	return callApp({
		appId,
		method: "list_item",
		args: [asaId, price],
		boxes: [{ appIndex: appId, name: boxName }],
	});
}

export async function buyItem(appId: number, asaId: number): Promise<string> {
	const boxName = concatBytes(textBytes("item_"), algosdk.encodeUint64(asaId));
	return callApp({
		appId,
		method: "buy_item",
		args: [asaId],
		boxes: [{ appIndex: appId, name: boxName }],
	});
}

export function getMarketplaceAppId(): number {
	if (!CONFIG.MARKETPLACE_APP_ID) throw new Error("NEXT_PUBLIC_MARKETPLACE_APP_ID not set");
	return CONFIG.MARKETPLACE_APP_ID;
}

// Enhanced data fetching functions
export async function getAllProposals(appId: number): Promise<Proposal[]> {
	const algod = getAlgod();
	const proposals: Proposal[] = [];
	
	// Try to get proposal count from global state first
	try {
		const state = await getAppGlobalState(appId);
		const proposalCount = Number(state["proposal_count"] || 0);
		
		// If we have a count, use it
		if (proposalCount > 0) {
			for (let i = 1; i <= proposalCount; i++) {
				try {
					const boxName = concatBytes(textBytes("prop_"), algosdk.encodeUint64(i));
					const boxData = await algod.getApplicationBoxByName(appId, boxName).do();
					
					if (boxData && boxData.value) {
						const proposal = parseProposalBoxData(boxData.value, i);
						if (proposal) proposals.push(proposal);
					}
				} catch (error) {
					// Box might not exist, skip this proposal
					continue;
				}
			}
		}
	} catch (error) {
		console.log("Could not read global state, trying to find proposals by iterating...");
	}
	
	// If no count or no proposals found, try to find proposals by checking common IDs
	// This is a fallback approach - in production, you'd want to track IDs properly
	if (proposals.length === 0) {
		// Try IDs 1-100 (reasonable limit for a DAO)
		for (let i = 1; i <= 100; i++) {
			try {
				const boxName = concatBytes(textBytes("prop_"), algosdk.encodeUint64(i));
				const boxData = await algod.getApplicationBoxByName(appId, boxName).do();
				
				if (boxData && boxData.value) {
					const proposal = parseProposalBoxData(boxData.value, i);
					if (proposal) proposals.push(proposal);
				}
			} catch (error) {
				// Box doesn't exist, continue
				if (i > 10 && proposals.length === 0) {
					// If we've checked 10 boxes and found nothing, stop
					break;
				}
				continue;
			}
		}
	}
	
	return proposals;
}

function parseProposalBoxData(boxValue: any, id: number): Proposal | null {
	try {
		const data = Buffer.from(boxValue, "base64");
		
		// Based on TEAL code: title (bytes), description (bytes), duration (uint), endTime (uint), votesFor (uint), votesAgainst (uint), votesAbstain (uint)
		// The TEAL code uses store/load which stores values in scratch space
		// Box storage format: we need to parse based on how TEAL stores it
		// Since TEAL uses box_put with multiple values, we need to parse them correctly
		
		// For now, let's assume a simpler format and parse what we can
		// In a real implementation, you'd need to match the exact TEAL storage format
		
		// Try to parse as: title (first 64 bytes), description (next 64 bytes), then uint64s for the rest
		let offset = 0;
		
		// Read title (up to 64 bytes, null-terminated)
		const titleEnd = data.indexOf(0, offset);
		const title = titleEnd > 0 
			? data.slice(offset, titleEnd).toString("utf8")
			: data.slice(offset, Math.min(offset + 64, data.length)).toString("utf8").replace(/\0/g, "");
		offset = Math.max(offset + 64, titleEnd > 0 ? titleEnd + 1 : offset + 64);
		
		// Read description (up to 64 bytes, null-terminated)
		const descEnd = data.indexOf(0, offset);
		const description = descEnd > offset
			? data.slice(offset, descEnd).toString("utf8")
			: data.slice(offset, Math.min(offset + 64, data.length)).toString("utf8").replace(/\0/g, "");
		offset = Math.max(offset + 64, descEnd > offset ? descEnd + 1 : offset + 64);
		
		// Read duration, endTime, votes (each as uint64 = 8 bytes)
		const duration = offset + 8 <= data.length ? Number(algosdk.decodeUint64(data.slice(offset, offset + 8), "bigint")) : 3600;
		offset += 8;
		
		const endTime = offset + 8 <= data.length ? Number(algosdk.decodeUint64(data.slice(offset, offset + 8), "bigint")) : Math.floor(Date.now() / 1000) + 3600;
		offset += 8;
		
		const votesFor = offset + 8 <= data.length ? Number(algosdk.decodeUint64(data.slice(offset, offset + 8), "bigint")) : 0;
		offset += 8;
		
		const votesAgainst = offset + 8 <= data.length ? Number(algosdk.decodeUint64(data.slice(offset, offset + 8), "bigint")) : 0;
		offset += 8;
		
		const votesAbstain = offset + 8 <= data.length ? Number(algosdk.decodeUint64(data.slice(offset, offset + 8), "bigint")) : 0;
		
		const currentTime = Math.floor(Date.now() / 1000);
		const status = endTime < currentTime ? 'closed' : 'active';
		
		return {
			id,
			title: title || `Proposal ${id}`,
			description: description || "",
			duration: Number(duration),
			endTime: Number(endTime),
			votes: {
				for: Number(votesFor),
				against: Number(votesAgainst),
				abstain: Number(votesAbstain)
			},
			status
		};
	} catch (error) {
		console.error(`Error parsing proposal box data for ID ${id}:`, error);
		return null;
	}
}

export async function getAllTreasuryRequests(appId: number): Promise<TreasuryRequest[]> {
	const algod = getAlgod();
	const requests: TreasuryRequest[] = [];
	
	// Try to get request count from global state first
	try {
		const state = await getAppGlobalState(appId);
		const requestCount = Number(state["withdraw_count"] || 0);
		
		if (requestCount > 0) {
			for (let i = 1; i <= requestCount; i++) {
				try {
					const boxName = concatBytes(textBytes("wd_"), algosdk.encodeUint64(i));
					const boxData = await algod.getApplicationBoxByName(appId, boxName).do();
					
					if (boxData && boxData.value) {
						const request = parseTreasuryBoxData(boxData.value, i);
						if (request) requests.push(request);
					}
				} catch (error) {
					continue;
				}
			}
		}
	} catch (error) {
		console.log("Could not read global state for treasury");
	}
	
	// Fallback: try to find requests by checking IDs
	if (requests.length === 0) {
		for (let i = 1; i <= 100; i++) {
			try {
				const boxName = concatBytes(textBytes("wd_"), algosdk.encodeUint64(i));
				const boxData = await algod.getApplicationBoxByName(appId, boxName).do();
				
				if (boxData && boxData.value) {
					const request = parseTreasuryBoxData(boxData.value, i);
					if (request) requests.push(request);
				}
			} catch (error) {
				if (i > 10 && requests.length === 0) break;
				continue;
			}
		}
	}
	
	return requests;
}

function parseTreasuryBoxData(boxValue: any, id: number): TreasuryRequest | null {
	try {
		const data = Buffer.from(boxValue, "base64");
		
		// Based on TEAL: amount (uint), toAddress (bytes), timestamp (uint)
		// The actual format depends on how TEAL serializes the data
		// Try multiple parsing strategies
		
		// Strategy 1: Assume uint64 (8 bytes) for amount, 32 bytes for address, uint64 for timestamp
		if (data.length >= 48) {
			try {
				const amount = Number(algosdk.decodeUint64(data.slice(0, 8), "bigint"));
				const toAddressBytes = data.slice(8, 40);
				const timestamp = Number(algosdk.decodeUint64(data.slice(40, 48), "bigint"));
				
				// Try to decode address
				let toAddress: string;
				try {
					toAddress = algosdk.encodeAddress(toAddressBytes);
				} catch {
					// If address decoding fails, try as string
					toAddress = toAddressBytes.toString("utf8").replace(/\0/g, "").slice(0, 58);
				}
				
				return {
					id,
					amount: Number(amount),
					toAddress,
					timestamp: Number(timestamp),
					status: 'pending'
				};
			} catch (error) {
				// Try alternative format
			}
		}
		
		// Strategy 2: Try parsing as ABI-encoded data or other format
		// For now, return a basic structure
		return {
			id,
			amount: data.length >= 8 ? Number(algosdk.decodeUint64(data.slice(0, 8), "bigint")) : 0,
			toAddress: "UNKNOWN",
			timestamp: Math.floor(Date.now() / 1000),
			status: 'pending'
		};
	} catch (error) {
		console.error(`Error parsing treasury box data for ID ${id}:`, error);
		return null;
	}
}

export async function getAllMarketplaceItems(appId: number): Promise<MarketplaceItem[]> {
	const algod = getAlgod();
	const items: MarketplaceItem[] = [];
	
	// Try to find marketplace items by checking common ASA IDs
	// In production, you'd want to track listed ASA IDs in global state or a separate index
	// For now, we'll try ASA IDs 1-1000 (reasonable range for testnet)
	for (let asaId = 1; asaId <= 1000; asaId++) {
		try {
			const boxName = concatBytes(textBytes("item_"), algosdk.encodeUint64(asaId));
			const boxData = await algod.getApplicationBoxByName(appId, boxName).do();
			
			if (boxData && boxData.value) {
				const item = parseMarketplaceBoxData(boxData.value, asaId);
				if (item) items.push(item);
			}
		} catch (error) {
			// Box doesn't exist, continue
			if (asaId > 50 && items.length === 0) {
				// If we've checked 50 ASAs and found nothing, stop
				break;
			}
			continue;
		}
	}
	
	return items;
}

function parseMarketplaceBoxData(boxValue: any, asaId: number): MarketplaceItem | null {
	try {
		const data = Buffer.from(boxValue, "base64");
		
		// Based on TEAL: asaId (uint), price (uint), seller (bytes)
		// Try to parse the data
		
		if (data.length >= 48) {
			try {
				const storedAsaId = Number(algosdk.decodeUint64(data.slice(0, 8), "bigint"));
				const price = Number(algosdk.decodeUint64(data.slice(8, 16), "bigint"));
				const sellerBytes = data.slice(16, 48);
				
				// Try to decode seller address
				let seller: string;
				try {
					seller = algosdk.encodeAddress(sellerBytes);
				} catch {
					seller = sellerBytes.toString("utf8").replace(/\0/g, "").slice(0, 58);
				}
				
				return {
					asaId: storedAsaId || asaId,
					price: Number(price),
					seller,
					status: 'listed',
					timestamp: Math.floor(Date.now() / 1000)
				};
			} catch (error) {
				// Try alternative format
			}
		}
		
		// Fallback: return basic structure
		return {
			asaId,
			price: data.length >= 16 ? Number(algosdk.decodeUint64(data.slice(8, 16), "bigint")) : 0,
			seller: "UNKNOWN",
			status: 'listed',
			timestamp: Math.floor(Date.now() / 1000)
		};
	} catch (error) {
		console.error(`Error parsing marketplace box data for ASA ${asaId}:`, error);
		return null;
	}
}

export async function getUserReputation(appId: number, address: string): Promise<number> {
	try {
		const algod = getAlgod();
		const accountInfo = await algod.accountInformation(address).do();
		const localState = accountInfo.appsLocalState || [];
		
		for (const app of localState) {
			if (Number(app.id) === appId) {
				const state = app.keyValue || [];
				for (const kv of state) {
					const key = Buffer.from(kv.key as unknown as string, "base64").toString("utf8");
					if (key === "reputation") {
						return Number(kv.value.uint);
					}
				}
			}
		}
		return 0;
	} catch (error) {
		return 0;
	}
}

// Utility functions for better error handling
export async function isAppDeployed(appId: number): Promise<boolean> {
	try {
		const algod = getAlgod();
		await algod.getApplicationByID(appId).do();
		return true;
	} catch (error) {
		return false;
	}
}

export async function getAppInfo(appId: number): Promise<any> {
	try {
		const algod = getAlgod();
		return await algod.getApplicationByID(appId).do();
	} catch (error) {
		throw new Error(`Failed to get app info for ${appId}: ${error}`);
	}
}
