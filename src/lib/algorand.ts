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
		boxes: opts.boxes as any,
		suggestedParams: sp,
	});

	const txId = txn.txID().toString();

	if (!pera) throw new Error("Wallet not available in this environment");
	const signed = await pera.signTransaction([[{ txn, signers: [sender] } as any]]);
	const blob = signed[0][0] as unknown as Uint8Array;
	await algod.sendRawTransaction(blob).do();
	await algosdk.waitForConfirmation(algod, txId, 4);
	return txId;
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
	const state = await getAppGlobalState(appId);
	const current = Number(state["proposal_count"] || 0);
	const nextId = current + 1;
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
	const state = await getAppGlobalState(appId);
	const current = Number(state["withdraw_count"] || 0);
	const nextId = current + 1;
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
	const state = await getAppGlobalState(appId);
	const proposalCount = Number(state["proposal_count"] || 0);
	const proposals: Proposal[] = [];
	
	for (let i = 1; i <= proposalCount; i++) {
		try {
			const boxName = concatBytes(textBytes("prop_"), algosdk.encodeUint64(i));
			const boxData = await algod.getApplicationBoxByName(appId, boxName).do();
			
			if (boxData && boxData.value) {
				const data = Buffer.from(boxData.value as unknown as string, "base64");
				const title = data.slice(0, 32).toString("utf8").replace(/\0/g, "");
				const description = data.slice(32, 64).toString("utf8").replace(/\0/g, "");
				const duration = data.readUInt32BE(64);
				const endTime = data.readUInt32BE(68);
				const votesFor = data.readUInt32BE(72);
				const votesAgainst = data.readUInt32BE(76);
				const votesAbstain = data.readUInt32BE(80);
				
				const currentTime = Math.floor(Date.now() / 1000);
				const status = endTime < currentTime ? 'closed' : 'active';
				
				proposals.push({
					id: i,
					title,
					description,
					duration,
					endTime,
					votes: {
						for: votesFor,
						against: votesAgainst,
						abstain: votesAbstain
					},
					status
				});
			}
		} catch (error) {
			// Box might not exist, skip this proposal
			continue;
		}
	}
	
	return proposals;
}

export async function getAllTreasuryRequests(appId: number): Promise<TreasuryRequest[]> {
	const algod = getAlgod();
	const state = await getAppGlobalState(appId);
	const requestCount = Number(state["withdraw_count"] || 0);
	const requests: TreasuryRequest[] = [];
	
	for (let i = 1; i <= requestCount; i++) {
		try {
			const boxName = concatBytes(textBytes("wd_"), algosdk.encodeUint64(i));
			const boxData = await algod.getApplicationBoxByName(appId, boxName).do();
			
			if (boxData && boxData.value) {
				const data = Buffer.from(boxData.value as unknown as string, "base64");
				const amount = data.readUInt32BE(0);
				const toAddress = data.slice(4, 36).toString("utf8").replace(/\0/g, "");
				const timestamp = data.readUInt32BE(36);
				
				requests.push({
					id: i,
					amount,
					toAddress,
					timestamp,
					status: 'pending' // This would need to be tracked separately
				});
			}
		} catch (error) {
			// Box might not exist, skip this request
			continue;
		}
	}
	
	return requests;
}

export async function getAllMarketplaceItems(appId: number): Promise<MarketplaceItem[]> {
	const algod = getAlgod();
	const items: MarketplaceItem[] = [];
	
	// This is a simplified implementation - in practice, you'd need to track listed items
	// For now, we'll return an empty array as the marketplace contract doesn't store all items
	return items;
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
