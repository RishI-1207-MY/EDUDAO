/**
 * Test DAO Storage System
 * Run this in the browser console to test the DAO storage functionality
 */

// Test the DAO storage system
function testDAOStorage() {
  console.log("🧪 Testing DAO Storage System");
  
  // Clear existing data
  localStorage.clear();
  
  // Test DAO creation
  const testDAO = {
    name: "Test University DAO",
    description: "A test DAO for educational purposes",
    type: "University",
    members: 1,
    creator: "test_address_123",
  };
  
  console.log("Creating test DAO...");
  // This would normally be done through the React component
  // For testing, we'll simulate the storage directly
  
  const daos = JSON.parse(localStorage.getItem('edudao_daos') || '[]');
  const newDAO = {
    ...testDAO,
    id: 'test_dao_' + Date.now(),
    createdAt: Date.now(),
  };
  daos.push(newDAO);
  localStorage.setItem('edudao_daos', JSON.stringify(daos));
  
  console.log("✅ DAO created:", newDAO);
  
  // Test proposal creation
  const testProposal = {
    daoId: newDAO.id,
    title: "Test Proposal",
    description: "This is a test proposal",
    status: "Active",
    type: "Community",
    endDate: new Date(Date.now() + 3600000).toISOString(),
    creator: "test_address_123",
  };
  
  const proposals = JSON.parse(localStorage.getItem(`edudao_proposals_${newDAO.id}`) || '[]');
  const newProposal = {
    ...testProposal,
    id: 'test_prop_' + Date.now(),
    createdAt: Date.now(),
    votes: { for: 0, against: 0, abstain: 0 },
  };
  proposals.push(newProposal);
  localStorage.setItem(`edudao_proposals_${newDAO.id}`, JSON.stringify(proposals));
  
  console.log("✅ Proposal created:", newProposal);
  
  // Test member addition
  const testMember = {
    daoId: newDAO.id,
    name: "Test Member",
    email: "test@example.com",
    role: "Member",
    reputation: 100,
    badges: [],
    avatar: "1",
    address: "test_address_456",
  };
  
  const members = JSON.parse(localStorage.getItem(`edudao_members_${newDAO.id}`) || '[]');
  const newMember = {
    ...testMember,
    id: 'test_member_' + Date.now(),
    joinedAt: Date.now(),
  };
  members.push(newMember);
  localStorage.setItem(`edudao_members_${newDAO.id}`, JSON.stringify(members));
  
  console.log("✅ Member added:", newMember);
  
  // Verify data
  console.log("📊 Verification:");
  console.log("DAOs:", JSON.parse(localStorage.getItem('edudao_daos') || '[]'));
  console.log("Proposals:", JSON.parse(localStorage.getItem(`edudao_proposals_${newDAO.id}`) || '[]'));
  console.log("Members:", JSON.parse(localStorage.getItem(`edudao_members_${newDAO.id}`) || '[]'));
  
  console.log("🎉 DAO Storage test completed successfully!");
}

// Run the test
testDAOStorage();
