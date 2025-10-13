export const daos = [
  { id: 'dao1', name: 'Stanford Blockchain Club', description: 'Governance for student-led blockchain initiatives.', members: 128, type: 'University' },
  { id: 'dao2', name: 'Climate Action NGO', description: 'Funding and managing projects to combat climate change.', members: 76, type: 'NGO' },
  { id: 'dao3', name: 'InnovateX Startup', description: 'Decentralized decision-making for a tech startup.', members: 24, type: 'Startup' },
];

export const proposals = [
  { id: 'prop1', title: 'Fund new research paper on ZK-proofs', status: 'Active', type: 'Funding', endDate: '2024-08-30', votes: { for: 75, against: 12, abstain: 10 } },
  { id: 'prop2', title: 'Elect new treasury committee member', status: 'Closed', type: 'Election', endDate: '2024-07-15', votes: { for: 98, against: 2, abstain: 5 } },
  { id: 'prop3', title: 'Update DAO bylaws for quadratic voting', status: 'Active', type: 'Bylaw Change', endDate: '2024-09-10', votes: { for: 45, against: 33, abstain: 8 } },
  { id: 'prop4', title: 'Sponsor a booth at ETHDenver 2025', status: 'Pending', type: 'Community', endDate: '2024-09-20', votes: { for: 0, against: 0, abstain: 0 } },
];

export const treasuryTransactions = [
  { id: 'txn1', date: '2024-07-20', amount: -5000, currency: 'USDC', status: 'Approved', description: 'Research grant for ZK-proofs paper' },
  { id: 'txn2', date: '2024-07-18', amount: -1200, currency: 'USDC', status: 'Approved', description: 'Cloud server costs Q2' },
  { id: 'txn3', date: '2024-07-12', amount: 10000, currency: 'USDC', status: 'Completed', description: 'Donation from Alumni Fund' },
  { id: 'txn4', date: '2024-07-25', amount: -3000, currency: 'USDC', status: 'Pending', description: 'ETHDenver Booth Sponsorship' },
];

export const members = [
  { id: 'user1', name: 'Alice Johnson', email: 'alice@stanford.edu', role: 'Admin', reputation: 1250, badges: ['genesis-member', 'top-voter'], avatar: '1' },
  { id: 'user2', name: 'Bob Williams', email: 'bob@stanford.edu', role: 'Member', reputation: 850, badges: ['proposer'], avatar: '2' },
  { id: 'user3', name: 'Charlie Brown', email: 'charlie@stanford.edu', role: 'Faculty', reputation: 2500, badges: ['treasury-signer', 'genesis-member'], avatar: '3' },
  { id: 'user4', name: 'Diana Miller', email: 'diana@stanford.edu', role: 'Member', reputation: 450, badges: [], avatar: '4' },
];

export const complianceDocs = [
    { id: 'doc1', document: 'Annual Financial Disclosure', status: 'Approved', expiry: '2025-01-15' },
    { id: 'doc2', document: 'Conflict of Interest Statement', status: 'Pending', expiry: '2024-08-31' },
    { id: 'doc3', document: 'Member Code of Conduct v2', status: 'Approved', expiry: 'N/A' },
];

export const marketplaceProjects = [
  { id: 'proj1', name: 'Decentralized UBI Study', fundingGoal: 50000, raised: 32000, imageId: '10', hint: 'research paper' },
  { id: 'proj2', name: 'Campus Carbon-offset NFTs', fundingGoal: 25000, raised: 25000, imageId: '11', hint: 'forest trees' },
  { id: 'proj3', name: 'Inter-University Hackathon', fundingGoal: 75000, raised: 15000, imageId: '12', hint: 'people coding' },
];

export const analytics = {
  participation: [
    { month: "Jan", total: Math.floor(Math.random() * 500), active: Math.floor(Math.random() * 300) },
    { month: "Feb", total: Math.floor(Math.random() * 500), active: Math.floor(Math.random() * 300) },
    { month: "Mar", total: Math.floor(Math.random() * 500), active: Math.floor(Math.random() * 300) },
    { month: "Apr", total: Math.floor(Math.random() * 500), active: Math.floor(Math.random() * 300) },
    { month: "May", total: Math.floor(Math.random() * 500), active: Math.floor(Math.random() * 300) },
    { month: "Jun", total: Math.floor(Math.random() * 500), active: Math.floor(Math.random() * 300) },
  ],
  proposalTrends: [
    { date: '2024-01', "Funding": 4, "Community": 2, "Bylaw Change": 1 },
    { date: '2024-02', "Funding": 3, "Community": 3, "Bylaw Change": 0 },
    { date: '2024-03', "Funding": 5, "Community": 1, "Bylaw Change": 2 },
    { date: '2024-04', "Funding": 2, "Community": 4, "Bylaw Change": 1 },
    { date: '2024-05', "Funding": 6, "Community": 2, "Bylaw Change": 0 },
    { date: '2024-06', "Funding": 4, "Community": 3, "Bylaw Change": 1 },
  ],
  voteDistribution: [
    { name: 'For', value: 489, fill: 'hsl(var(--chart-1))' },
    { name: 'Against', value: 123, fill: 'hsl(var(--chart-2))' },
    { name: 'Abstain', value: 78, fill: 'hsl(var(--chart-3))' },
  ],
};
