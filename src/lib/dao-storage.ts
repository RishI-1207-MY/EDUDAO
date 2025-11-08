/**
 * DAO Data Storage and Management
 * Handles persistence of DAO data in localStorage and smart contract sync
 */

export interface DAO {
  id: string;
  name: string;
  description: string;
  members: number;
  type: 'University' | 'NGO' | 'Startup' | 'Community';
  createdAt: number;
  creator: string;
  governanceAppId?: number;
  reputationAppId?: number;
  treasuryAppId?: number;
  marketplaceAppId?: number;
}

export interface Proposal {
  id: string;
  daoId: string;
  title: string;
  description: string;
  status: 'Active' | 'Closed' | 'Pending';
  type: 'Funding' | 'Election' | 'Bylaw Change' | 'Community';
  endDate: string;
  votes: {
    for: number;
    against: number;
    abstain: number;
  };
  creator: string;
  createdAt: number;
  smartContractId?: number;
}

export interface Member {
  id: string;
  daoId: string;
  name: string;
  email: string;
  role: 'Admin' | 'Member' | 'Faculty' | 'Observer';
  reputation: number;
  badges: string[];
  avatar: string;
  address: string;
  joinedAt: number;
}

export interface TreasuryTransaction {
  id: string;
  daoId: string;
  date: string;
  amount: number;
  currency: string;
  status: 'Approved' | 'Pending' | 'Completed' | 'Rejected';
  description: string;
  proposer: string;
  approvers: string[];
  smartContractId?: number;
}

class DAOStorage {
  private static instance: DAOStorage;
  private currentDAO: DAO | null = null;

  private constructor() {
    // Only load from localStorage if we're in the browser
    if (typeof window !== 'undefined') {
      this.loadCurrentDAO();
    }
  }

  public static getInstance(): DAOStorage {
    if (!DAOStorage.instance) {
      DAOStorage.instance = new DAOStorage();
    }
    return DAOStorage.instance;
  }

  private isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }

  // DAO Management
  public createDAO(dao: Omit<DAO, 'id' | 'createdAt'>): DAO {
    const newDAO: DAO = {
      ...dao,
      id: this.generateId(),
      createdAt: Date.now(),
    };

    // Store in localStorage (only in browser)
    if (this.isBrowser()) {
      const daos = this.getAllDAOs();
      daos.push(newDAO);
      localStorage.setItem('edudao_daos', JSON.stringify(daos));

      // Set as current DAO
      this.setCurrentDAO(newDAO);
    }

    return newDAO;
  }

  public getAllDAOs(): DAO[] {
    if (!this.isBrowser()) return [];
    const stored = localStorage.getItem('edudao_daos');
    return stored ? JSON.parse(stored) : [];
  }

  public getDAO(id: string): DAO | null {
    const daos = this.getAllDAOs();
    return daos.find(dao => dao.id === id) || null;
  }

  public updateDAO(id: string, updates: Partial<DAO>): boolean {
    if (!this.isBrowser()) return false;
    const daos = this.getAllDAOs();
    const index = daos.findIndex(dao => dao.id === id);
    
    if (index === -1) return false;

    daos[index] = { ...daos[index], ...updates };
    localStorage.setItem('edudao_daos', JSON.stringify(daos));

    // Update current DAO if it's the one being updated
    if (this.currentDAO?.id === id) {
      this.currentDAO = daos[index];
    }

    return true;
  }

  public setCurrentDAO(dao: DAO | null): void {
    this.currentDAO = dao;
    if (!this.isBrowser()) return;
    if (dao) {
      localStorage.setItem('edudao_current_dao', JSON.stringify(dao));
    } else {
      localStorage.removeItem('edudao_current_dao');
    }
  }

  public getCurrentDAO(): DAO | null {
    return this.currentDAO;
  }

  private loadCurrentDAO(): void {
    if (!this.isBrowser()) return;
    const stored = localStorage.getItem('edudao_current_dao');
    if (stored) {
      this.currentDAO = JSON.parse(stored);
    }
  }

  // Proposal Management
  public createProposal(proposal: Omit<Proposal, 'id' | 'createdAt' | 'votes'>): Proposal {
    const newProposal: Proposal = {
      ...proposal,
      id: this.generateId(),
      createdAt: Date.now(),
      votes: { for: 0, against: 0, abstain: 0 },
    };

    if (this.isBrowser()) {
      const proposals = this.getProposals(proposal.daoId);
      proposals.push(newProposal);
      this.saveProposals(proposal.daoId, proposals);
    }

    return newProposal;
  }

  public getProposals(daoId: string): Proposal[] {
    if (!this.isBrowser()) return [];
    const stored = localStorage.getItem(`edudao_proposals_${daoId}`);
    return stored ? JSON.parse(stored) : [];
  }

  public updateProposal(daoId: string, proposalId: string, updates: Partial<Proposal>): boolean {
    if (!this.isBrowser()) return false;
    const proposals = this.getProposals(daoId);
    const index = proposals.findIndex(p => p.id === proposalId);
    
    if (index === -1) return false;

    proposals[index] = { ...proposals[index], ...updates };
    this.saveProposals(daoId, proposals);
    return true;
  }

  public voteOnProposal(daoId: string, proposalId: string, voteType: 'for' | 'against' | 'abstain', voterAddress: string): boolean {
    if (!this.isBrowser()) return false;
    const proposals = this.getProposals(daoId);
    const proposal = proposals.find(p => p.id === proposalId);
    
    if (!proposal) return false;

    // Check if user already voted (simple implementation)
    const voteKey = `vote_${proposalId}_${voterAddress}`;
    const hasVoted = localStorage.getItem(voteKey);
    
    if (hasVoted) {
      console.warn('User has already voted on this proposal');
      return false;
    }

    // Update vote counts
    proposal.votes[voteType]++;
    this.saveProposals(daoId, proposals);

    // Mark as voted
    localStorage.setItem(voteKey, voteType);

    return true;
  }

  private saveProposals(daoId: string, proposals: Proposal[]): void {
    if (!this.isBrowser()) return;
    localStorage.setItem(`edudao_proposals_${daoId}`, JSON.stringify(proposals));
  }

  // Member Management
  public addMember(member: Omit<Member, 'id' | 'joinedAt'>): Member {
    const newMember: Member = {
      ...member,
      id: this.generateId(),
      joinedAt: Date.now(),
    };

    if (this.isBrowser()) {
      const members = this.getMembers(member.daoId);
      members.push(newMember);
      this.saveMembers(member.daoId, members);
    }

    return newMember;
  }

  public getMembers(daoId: string): Member[] {
    if (!this.isBrowser()) return [];
    const stored = localStorage.getItem(`edudao_members_${daoId}`);
    return stored ? JSON.parse(stored) : [];
  }

  public updateMember(daoId: string, memberId: string, updates: Partial<Member>): boolean {
    if (!this.isBrowser()) return false;
    const members = this.getMembers(daoId);
    const index = members.findIndex(m => m.id === memberId);
    
    if (index === -1) return false;

    members[index] = { ...members[index], ...updates };
    this.saveMembers(daoId, members);
    return true;
  }

  public awardReputation(daoId: string, memberId: string, points: number): boolean {
    if (!this.isBrowser()) return false;
    const members = this.getMembers(daoId);
    const member = members.find(m => m.id === memberId);
    
    if (!member) return false;

    member.reputation += points;
    this.saveMembers(daoId, members);
    return true;
  }

  private saveMembers(daoId: string, members: Member[]): void {
    if (!this.isBrowser()) return;
    localStorage.setItem(`edudao_members_${daoId}`, JSON.stringify(members));
  }

  // Treasury Management
  public createTreasuryTransaction(transaction: Omit<TreasuryTransaction, 'id' | 'approvers'>): TreasuryTransaction {
    const newTransaction: TreasuryTransaction = {
      ...transaction,
      id: this.generateId(),
      approvers: [],
    };

    if (this.isBrowser()) {
      const transactions = this.getTreasuryTransactions(transaction.daoId);
      transactions.push(newTransaction);
      this.saveTreasuryTransactions(transaction.daoId, transactions);
    }

    return newTransaction;
  }

  public getTreasuryTransactions(daoId: string): TreasuryTransaction[] {
    if (!this.isBrowser()) return [];
    const stored = localStorage.getItem(`edudao_treasury_${daoId}`);
    return stored ? JSON.parse(stored) : [];
  }

  public approveTransaction(daoId: string, transactionId: string, approverAddress: string): boolean {
    if (!this.isBrowser()) return false;
    const transactions = this.getTreasuryTransactions(daoId);
    const transaction = transactions.find(t => t.id === transactionId);
    
    if (!transaction) return false;

    // Check if already approved by this approver
    if (transaction.approvers.includes(approverAddress)) {
      return false;
    }

    transaction.approvers.push(approverAddress);
    
    // Check if enough approvals (simple threshold of 2)
    if (transaction.approvers.length >= 2) {
      transaction.status = 'Approved';
    }

    this.saveTreasuryTransactions(daoId, transactions);
    return true;
  }

  private saveTreasuryTransactions(daoId: string, transactions: TreasuryTransaction[]): void {
    if (!this.isBrowser()) return;
    localStorage.setItem(`edudao_treasury_${daoId}`, JSON.stringify(transactions));
  }

  // Utility methods
  private generateId(): string {
    return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
  }

  public clearAllData(): void {
    if (!this.isBrowser()) return;
    const keys = Object.keys(localStorage).filter(key => key.startsWith('edudao_'));
    keys.forEach(key => localStorage.removeItem(key));
    this.currentDAO = null;
  }

  // Smart Contract Integration
  public async syncWithSmartContracts(): Promise<void> {
    if (!this.currentDAO) return;

    // This would integrate with the actual smart contracts
    // For now, we'll just log that sync would happen
    console.log('Syncing DAO data with smart contracts...', this.currentDAO);
  }
}

// Only create instance in browser environment
export const daoStorage = typeof window !== 'undefined' 
  ? DAOStorage.getInstance() 
  : null as any as DAOStorage;
