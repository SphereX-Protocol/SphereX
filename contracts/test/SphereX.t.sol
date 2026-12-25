// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { TestBase } from "./TestBase.sol";
import { MockMYRC, MockUSDC } from "../src/base/MinimalERC20.sol";
import { SphereXIdentity } from "../src/SphereXIdentity.sol";
import { SphereXCredentials } from "../src/SphereXCredentials.sol";
import { SphereXBountyEscrow } from "../src/SphereXBountyEscrow.sol";

contract ReentrantSponsorReceiver {
    SphereXBountyEscrow public escrow;
    uint256 public oppId;
    bool public attacked;

    constructor(SphereXBountyEscrow _escrow) {
        escrow = _escrow;
    }

    function createAndAttack(uint256 amount, uint64 deadline) external payable {
        oppId = escrow.createOpportunity{ value: amount }(
            SphereXBountyEscrow.OpportunityKind.BOUNTY,
            address(0),
            "TEIZA",
            amount,
            0,
            deadline,
            "Reentrancy Test",
            "ipfs://meta"
        );
    }

    function triggerCancel() external {
        escrow.cancelAndRefund(oppId);
    }

    receive() external payable {
        if (!attacked) {
            attacked = true;
            try escrow.cancelAndRefund(oppId) {} catch {}
        }
    }
}

contract SphereXTest is TestBase {
    MockMYRC internal myrc;
    MockUSDC internal usdc;
    SphereXIdentity internal identity;
    SphereXCredentials internal credentials;
    SphereXBountyEscrow internal escrow;

    address internal admin = address(0xA11CE);
    address internal issuer = address(0x155E);
    address internal sponsor = address(0x5000);
    address internal amira = address(0xB001);
    address internal farrukh = address(0xB002);
    address internal outsider = address(0xDEAD);

    function setUp() public {
        vm.startPrank(admin);
        myrc = new MockMYRC();
        usdc = new MockUSDC();
        identity = new SphereXIdentity();
        credentials = new SphereXCredentials();
        escrow = new SphereXBountyEscrow(address(identity), address(credentials));

        credentials.setAuthorizedMinter(address(escrow), true);
        identity.setTrustedIssuer(issuer, true);
        vm.stopPrank();

        vm.deal(sponsor, 100 ether);
        vm.deal(amira, 10 ether);
        vm.deal(farrukh, 10 ether);
        myrc.faucetMint(sponsor, 100_000 ether);
        usdc.faucetMint(sponsor, 50_000 * 1e6);
    }

    function testRegisterHandleAndResolve() public {
        vm.prank(amira);
        identity.registerHandle("amira-dev", "ipfs://amira-profile");

        assertEq(identity.resolveHandle("amira-dev"), amira, "resolve handle");
        assertEq(identity.didOf(amira), "did:teiza:amira-dev", "did uri");
        assertEq(identity.totalProfiles(), 1, "total profiles");

        SphereXIdentity.Profile memory p = identity.getProfile(amira);
        assertEq(p.handle, "amira-dev", "profile handle");
        assertEq(p.tier, 0, "default tier 0");
    }

    function testInvalidHandlesRevert() public {
        vm.startPrank(amira);
        vm.expectRevert(SphereXIdentity.InvalidHandle.selector);
        identity.registerHandle("ab", "ipfs://x");

        vm.expectRevert(SphereXIdentity.InvalidHandle.selector);
        identity.registerHandle("-leading", "ipfs://x");

        vm.expectRevert(SphereXIdentity.InvalidHandle.selector);
        identity.registerHandle("trailing-", "ipfs://x");

        vm.expectRevert(SphereXIdentity.InvalidHandle.selector);
        identity.registerHandle("UpperCase", "ipfs://x");
        vm.stopPrank();
    }

    function testDuplicateHandleReverts() public {
        vm.prank(amira);
        identity.registerHandle("builder01", "ipfs://a");

        vm.prank(farrukh);
        vm.expectRevert(SphereXIdentity.HandleAlreadyTaken.selector);
        identity.registerHandle("builder01", "ipfs://b");
    }

    function testUpdateAndTransferHandle() public {
        vm.prank(amira);
        identity.registerHandle("amira", "ipfs://v1");

        vm.prank(amira);
        identity.updateProfile("ipfs://v2");
        assertEq(identity.getProfile(amira).metadataUri, "ipfs://v2", "updated metadata");

        vm.prank(amira);
        identity.transferHandle("amira", farrukh);
        assertEq(identity.resolveHandle("amira"), farrukh, "new owner");
        assertEq(identity.didOf(amira), "", "old owner cleared");
        assertEq(identity.didOf(farrukh), "did:teiza:amira", "new owner did");
    }

    function testSSDIDAttestationStoresOnlyCommitment() public {
        vm.prank(amira);
        identity.registerHandle("amira", "ipfs://a");

        bytes32 commitment = keccak256("did:teiza:amira|ITParkDushanbe|salt123");
        vm.prank(issuer);
        identity.attestTier(amira, 1, commitment, "IT Park Dushanbe");

        SphereXIdentity.Profile memory p = identity.getProfile(amira);
        assertEq(p.tier, 1, "tier 1 attested");
        assertEq(p.credentialCommitment, commitment, "commitment stored");
        assertEq(p.issuerLabel, "IT Park Dushanbe", "issuer label");
    }

    function testUnauthorizedAttestationReverts() public {
        bytes32 commitment = keccak256("fake");
        vm.prank(outsider);
        vm.expectRevert(SphereXIdentity.Unauthorized.selector);
        identity.attestTier(amira, 2, commitment, "Fake Issuer");
    }

    function testEmptyCommitmentForNonZeroTierReverts() public {
        vm.prank(issuer);
        vm.expectRevert(SphereXIdentity.EmptyCommitment.selector);
        identity.attestTier(amira, 1, bytes32(0), "IT Park Dushanbe");
    }

    function testSoulboundCredentialLockedAndNonTransferable() public {
        vm.prank(admin);
        uint256 tokenId = credentials.mintCredential(
            amira,
            SphereXCredentials.CredentialKind.VERIFICATION,
            "Verified Talent SSDID",
            0,
            0,
            "SSDID",
            keccak256("proof")
        );

        assertTrue(credentials.locked(tokenId), "ERC-5192 locked");
        assertTrue(credentials.supportsInterface(0xb45a3c0e), "ERC-5192 interface");
        assertEq(credentials.ownerOf(tokenId), amira, "owner");

        vm.startPrank(amira);
        vm.expectRevert(SphereXCredentials.SoulboundTransferDisabled.selector);
        credentials.transferFrom(amira, farrukh, tokenId);

        vm.expectRevert(SphereXCredentials.SoulboundTransferDisabled.selector);
        credentials.approve(farrukh, tokenId);

        vm.expectRevert(SphereXCredentials.SoulboundTransferDisabled.selector);
        credentials.safeTransferFrom(amira, farrukh, tokenId);
        vm.stopPrank();
    }

    function testMyrcBountyAtomicPayoutAndSoulboundMint() public {
        vm.startPrank(sponsor);
        myrc.approve(address(escrow), 18_000 ether);
        uint256 oppId = escrow.createOpportunity(
            SphereXBountyEscrow.OpportunityKind.BOUNTY,
            address(myrc),
            "MYRC",
            18_000 ether,
            0,
            uint64(block.timestamp + 14 days),
            "MYRC Shariah Settlement SDK",
            "ipfs://bounty-1"
        );
        vm.stopPrank();

        assertTrue(escrow.isZeroYield(), "Ju'alah zero yield");

        vm.prank(amira);
        escrow.submitWork(oppId, "https://github.com/amira/myrc-sdk", keccak256("sub-1"));

        vm.prank(farrukh);
        escrow.submitWork(oppId, "https://github.com/farrukh/myrc-sdk", keccak256("sub-2"));

        address[] memory winners = new address[](2);
        winners[0] = amira;
        winners[1] = farrukh;

        uint256[] memory amounts = new uint256[](2);
        amounts[0] = 12_000 ether;
        amounts[1] = 5_000 ether;

        string[] memory titles = new string[](2);
        titles[0] = "1st Place - MYRC SDK";
        titles[1] = "2nd Place - MYRC SDK";

        uint256 sponsorBefore = myrc.balanceOf(sponsor);

        vm.prank(sponsor);
        escrow.awardAndDistribute(oppId, winners, amounts, titles, true);

        assertEq(myrc.balanceOf(amira), 12_000 ether, "amira paid");
        assertEq(myrc.balanceOf(farrukh), 5_000 ether, "farrukh paid");
        assertEq(myrc.balanceOf(sponsor), sponsorBefore + 1_000 ether, "remainder refunded");

        assertEq(credentials.balanceOf(amira), 1, "amira badge minted");
        assertEq(credentials.balanceOf(farrukh), 1, "farrukh badge minted");
        assertEq(
            uint256(escrow.getOpportunity(oppId).status),
            uint256(SphereXBountyEscrow.OpportunityStatus.COMPLETED),
            "completed"
        );
    }

    function testNativeTeizaHackathonFlow() public {
        vm.prank(sponsor);
        uint256 oppId = escrow.createOpportunity{ value: 10 ether }(
            SphereXBountyEscrow.OpportunityKind.HACKATHON,
            address(0),
            "TEIZA",
            10 ether,
            0,
            uint64(block.timestamp + 30 days),
            "Malaysia-Tajikistan Corridor Hackathon",
            "ipfs://hack-1"
        );

        vm.prank(amira);
        escrow.submitWork(oppId, "https://github.com/amira/corridor", keccak256("hack-sub"));

        address[] memory winners = new address[](1);
        winners[0] = amira;
        uint256[] memory amounts = new uint256[](1);
        amounts[0] = 10 ether;
        string[] memory titles = new string[](1);
        titles[0] = "Grand Winner - Corridor Hackathon";

        uint256 amiraBefore = amira.balance;
        vm.prank(sponsor);
        escrow.awardAndDistribute(oppId, winners, amounts, titles, true);

        assertEq(amira.balance, amiraBefore + 10 ether, "native TEIZA paid");
        uint256[] memory ids = credentials.tokensOfOwner(amira);
        assertEq(ids.length, 1, "badge count");
        assertEq(
            uint256(credentials.getCredential(ids[0]).kind),
            uint256(SphereXCredentials.CredentialKind.HACKATHON),
            "hackathon badge kind"
        );
    }

    function testTier2SovraGatingEnforced() public {
        vm.startPrank(sponsor);
        usdc.approve(address(escrow), 25_000 * 1e6);
        uint256 oppId = escrow.createOpportunity(
            SphereXBountyEscrow.OpportunityKind.GRANT,
            address(usdc),
            "USDC",
            25_000 * 1e6,
            2,
            uint64(block.timestamp + 30 days),
            "SOVRA Audit Node RFP",
            "ipfs://rfp"
        );
        vm.stopPrank();

        vm.prank(amira);
        vm.expectRevert(
            abi.encodeWithSelector(SphereXBountyEscrow.TierRequirementNotMet.selector, 2, 0)
        );
        escrow.submitWork(oppId, "https://github.com/amira/audit", keccak256("audit"));

        vm.prank(issuer);
        identity.attestTier(amira, 2, keccak256("sovra-cleared"), "TEIZA Consortium");

        vm.prank(amira);
        escrow.submitWork(oppId, "https://github.com/amira/audit", keccak256("audit"));
        assertEq(escrow.getOpportunity(oppId).submissionCount, 1, "submission accepted after tier 2");
    }

    function testDuplicateSubmissionReverts() public {
        vm.prank(sponsor);
        uint256 oppId = escrow.createOpportunity{ value: 1 ether }(
            SphereXBountyEscrow.OpportunityKind.BOUNTY,
            address(0),
            "TEIZA",
            1 ether,
            0,
            uint64(block.timestamp + 7 days),
            "Dup Test",
            "ipfs://dup"
        );

        vm.prank(amira);
        escrow.submitWork(oppId, "https://a", keccak256("1"));

        vm.prank(amira);
        vm.expectRevert(SphereXBountyEscrow.DuplicateSubmission.selector);
        escrow.submitWork(oppId, "https://b", keccak256("2"));
    }

    function testDeadlinePassedReverts() public {
        uint64 deadline = uint64(block.timestamp + 1 days);
        vm.prank(sponsor);
        uint256 oppId = escrow.createOpportunity{ value: 1 ether }(
            SphereXBountyEscrow.OpportunityKind.BOUNTY,
            address(0),
            "TEIZA",
            1 ether,
            0,
            deadline,
            "Deadline Test",
            "ipfs://dl"
        );

        vm.warp(deadline + 1);
        vm.prank(amira);
        vm.expectRevert(SphereXBountyEscrow.DeadlinePassed.selector);
        escrow.submitWork(oppId, "https://late", keccak256("late"));
    }

    function testBudgetExceededReverts() public {
        vm.startPrank(sponsor);
        myrc.approve(address(escrow), 1_000 ether);
        uint256 oppId = escrow.createOpportunity(
            SphereXBountyEscrow.OpportunityKind.BOUNTY,
            address(myrc),
            "MYRC",
            1_000 ether,
            0,
            uint64(block.timestamp + 7 days),
            "Overflow Test",
            "ipfs://ovf"
        );

        address[] memory winners = new address[](1);
        winners[0] = amira;
        uint256[] memory amounts = new uint256[](1);
        amounts[0] = 1_500 ether;
        string[] memory titles = new string[](1);
        titles[0] = "Too Much";

        vm.expectRevert(SphereXBountyEscrow.BudgetExceeded.selector);
        escrow.awardAndDistribute(oppId, winners, amounts, titles, false);
        vm.stopPrank();
    }

    function testCancelAndRefund() public {
        uint256 beforeBal = sponsor.balance;
        vm.prank(sponsor);
        uint256 oppId = escrow.createOpportunity{ value: 5 ether }(
            SphereXBountyEscrow.OpportunityKind.BOUNTY,
            address(0),
            "TEIZA",
            5 ether,
            0,
            uint64(block.timestamp + 7 days),
            "Cancel Test",
            "ipfs://cancel"
        );

        assertEq(sponsor.balance, beforeBal - 5 ether, "escrowed");

        vm.prank(outsider);
        vm.expectRevert(SphereXBountyEscrow.NotSponsor.selector);
        escrow.cancelAndRefund(oppId);

        vm.prank(sponsor);
        escrow.cancelAndRefund(oppId);
        assertEq(sponsor.balance, beforeBal, "refunded");
        assertEq(
            uint256(escrow.getOpportunity(oppId).status),
            uint256(SphereXBountyEscrow.OpportunityStatus.CANCELLED),
            "cancelled"
        );
    }

    function testReentrancyBlockedOnCancel() public {
        ReentrantSponsorReceiver attacker = new ReentrantSponsorReceiver(escrow);
        attacker.createAndAttack{ value: 5 ether }(5 ether, uint64(block.timestamp + 7 days));

        assertEq(address(attacker).balance, 0, "escrowed");
        attacker.triggerCancel();
        assertTrue(attacker.attacked(), "reentrant call attempted");
        assertEq(address(attacker).balance, 5 ether, "only refunded once");
    }

    function testSetAvatarAndAddPortfolioProjects() public {
        vm.prank(amira);
        identity.registerHandle("amira", "ipfs://bafkreiprofilev1");

        vm.prank(amira);
        identity.setAvatar("ipfs://bafkreiavatar123");
        assertEq(identity.getProfile(amira).avatarUri, "ipfs://bafkreiavatar123", "avatar saved");

        vm.prank(amira);
        uint256 projId = identity.addProject(
            "MYRC Ju'alah Escrow",
            "ipfs://bafkreiproject456",
            address(escrow)
        );
        assertEq(projId, 1, "first project id");

        SphereXIdentity.PortfolioProject[] memory list = identity.getProjects(amira);
        assertEq(list.length, 1, "project count");
        assertEq(list[0].title, "MYRC Ju'alah Escrow", "project title");
        assertEq(list[0].metadataUri, "ipfs://bafkreiproject456", "project ipfs uri");
        assertEq(list[0].deployedContract, address(escrow), "project contract");
    }

    function testAvatarAndProjectRequireRegisteredHandle() public {
        vm.startPrank(outsider);
        vm.expectRevert(SphereXIdentity.ProfileNotRegistered.selector);
        identity.setAvatar("ipfs://bafkreifail");

        vm.expectRevert(SphereXIdentity.ProfileNotRegistered.selector);
        identity.addProject("Unregistered", "ipfs://bafkreifail", address(0));
        vm.stopPrank();
    }

    function testIssueCertificateStoresIpfsUriAndLocksSoulbound() public {
        bytes32 proof = keccak256("SX-CERT-2026-001|amira|TEIZA");
        vm.prank(admin);
        uint256 certId = credentials.issueCertificate(
            amira,
            "TEIZA Solidity & zkEVM Developer",
            "TEIZA Foundation",
            "ipfs://bafkreicertificate001",
            proof
        );

        assertTrue(credentials.locked(certId), "certificate locked");
        assertEq(credentials.ownerOf(certId), amira, "cert recipient");
        assertEq(credentials.tokenMetadataUri(certId), "ipfs://bafkreicertificate001", "cert uri");
        assertEq(credentials.issuerOrgOf(certId), "TEIZA Foundation", "issuer org");
        assertEq(
            uint256(credentials.getCredential(certId).kind),
            uint256(SphereXCredentials.CredentialKind.CERTIFICATE),
            "cert kind"
        );

        vm.prank(amira);
        vm.expectRevert(SphereXCredentials.SoulboundTransferDisabled.selector);
        credentials.transferFrom(amira, farrukh, certId);
    }

    function testMintAchievementAndBlockUnauthorizedIssuer() public {
        vm.prank(outsider);
        vm.expectRevert(SphereXCredentials.Unauthorized.selector);
        credentials.mintAchievement(
            amira,
            "Fake Achievement",
            "ipfs://bafkreifake",
            keccak256("fake")
        );

        vm.prank(admin);
        uint256 achId = credentials.mintAchievement(
            amira,
            "Genesis .teiza Pioneer",
            "ipfs://bafkreiachv001",
            keccak256("achv-pioneer")
        );

        assertTrue(credentials.locked(achId), "achievement locked");
        assertEq(
            uint256(credentials.getCredential(achId).kind),
            uint256(SphereXCredentials.CredentialKind.ACHIEVEMENT),
            "achievement kind"
        );
    }

    function testPaidHandleTieredPricingMYRC() public {
        address treasury = address(0xFEE1);
        vm.prank(admin);
        identity.setFeeConfig(address(myrc), treasury, 500 ether, 100 ether, 10 ether);

        myrc.faucetMint(amira, 1_000 ether);
        myrc.faucetMint(farrukh, 1_000 ether);

        assertEq(identity.getHandlePrice("pay"), 500 ether, "3-char price");
        assertEq(identity.getHandlePrice("zkvm"), 100 ether, "4-char price");
        assertEq(identity.getHandlePrice("amira"), 10 ether, "5+ char price");

        // Insufficient allowance reverts
        vm.prank(amira);
        vm.expectRevert();
        identity.registerHandle("amira", "ipfs://amira");

        // 5+ char = 10 MYRC
        vm.startPrank(amira);
        myrc.approve(address(identity), 10 ether);
        identity.registerHandle("amira", "ipfs://amira");
        vm.stopPrank();
        assertEq(myrc.balanceOf(treasury), 10 ether, "treasury received 10 MYRC");

        // 4 char = 100 MYRC
        vm.startPrank(farrukh);
        myrc.approve(address(identity), 100 ether);
        identity.registerHandle("zkvm", "ipfs://zkvm");
        vm.stopPrank();
        assertEq(myrc.balanceOf(treasury), 110 ether, "treasury received 100 MYRC");

        // 3 char = 500 MYRC
        address whale = address(0xC001);
        myrc.faucetMint(whale, 500 ether);
        vm.startPrank(whale);
        myrc.approve(address(identity), 500 ether);
        identity.registerHandle("pay", "ipfs://pay");
        vm.stopPrank();
        assertEq(myrc.balanceOf(treasury), 610 ether, "treasury received 500 MYRC");
    }

    function testReservedHandlesRevert() public {
        vm.startPrank(amira);
        vm.expectRevert(SphereXIdentity.HandleReserved.selector);
        identity.registerHandle("teiza", "ipfs://x");

        vm.expectRevert(SphereXIdentity.HandleReserved.selector);
        identity.registerHandle("mydac", "ipfs://x");

        vm.expectRevert(SphereXIdentity.HandleReserved.selector);
        identity.registerHandle("myrc", "ipfs://x");
        vm.stopPrank();

        assertTrue(!identity.isHandleAvailable("teiza"), "teiza reserved");
    }

    function testVoucherCodeFreeMintAndShortHandleBlocked() public {
        address treasury = address(0xFEE2);
        vm.startPrank(admin);
        identity.setFeeConfig(address(myrc), treasury, 500 ether, 100 ether, 10 ether);
        identity.createVoucher(keccak256("TEIZA-HACK-2026"), 1);
        vm.stopPrank();

        // Short 4-char handle blocked for voucher
        vm.prank(amira);
        vm.expectRevert(SphereXIdentity.VoucherNotEligibleForShortHandle.selector);
        identity.registerHandleWithVoucher("zkvm", "ipfs://zkvm", "TEIZA-HACK-2026");

        // 5+ char handle free with valid voucher
        vm.prank(amira);
        identity.registerHandleWithVoucher("amira-hack", "ipfs://amira", "TEIZA-HACK-2026");
        assertEq(identity.resolveHandle("amira-hack"), amira, "voucher owner");
        assertEq(myrc.balanceOf(treasury), 0, "no fee charged");

        // Exhausted voucher reverts
        vm.prank(farrukh);
        vm.expectRevert(SphereXIdentity.InvalidVoucher.selector);
        identity.registerHandleWithVoucher("farrukh-hack", "ipfs://farrukh", "TEIZA-HACK-2026");
    }

    function testHandleRenewalExtendsExpiry() public {
        address treasury = address(0xFEE3);
        vm.prank(admin);
        identity.setFeeConfig(address(myrc), treasury, 500 ether, 100 ether, 10 ether);

        myrc.faucetMint(amira, 20 ether);
        vm.startPrank(amira);
        myrc.approve(address(identity), 20 ether);
        identity.registerHandle("amira", "ipfs://v1");
        uint64 firstExpiry = identity.expiryOf("amira");

        identity.renewHandle("amira");
        uint64 renewedExpiry = identity.expiryOf("amira");
        vm.stopPrank();

        assertEq(uint256(renewedExpiry), uint256(firstExpiry) + 365 days, "extended 1 yr");
        assertEq(myrc.balanceOf(treasury), 20 ether, "charged renewal fee");
    }

    function testExpiredHandleCanBeReclaimedAfterGracePeriod() public {
        address treasury = address(0xFEE4);
        vm.prank(admin);
        identity.setFeeConfig(address(myrc), treasury, 500 ether, 100 ether, 10 ether);

        myrc.faucetMint(amira, 10 ether);
        myrc.faucetMint(farrukh, 10 ether);

        vm.startPrank(amira);
        myrc.approve(address(identity), 10 ether);
        identity.registerHandle("builder01", "ipfs://amira");
        vm.stopPrank();

        // Still locked during grace period
        vm.warp(block.timestamp + 365 days + 15 days);
        assertTrue(!identity.isHandleAvailable("builder01"), "protected during grace");

        // Reclaimable after grace period
        vm.warp(block.timestamp + 16 days);
        assertTrue(identity.isHandleAvailable("builder01"), "available post-grace");

        vm.startPrank(farrukh);
        myrc.approve(address(identity), 10 ether);
        identity.registerHandle("builder01", "ipfs://farrukh");
        vm.stopPrank();

        assertEq(identity.resolveHandle("builder01"), farrukh, "reclaimed by farrukh");
        assertEq(identity.didOf(amira), "", "previous owner cleared");
    }

    function testRequireHandleToSubmitEnforced() public {
        vm.prank(admin);
        escrow.setRequireHandleToSubmit(true);

        vm.prank(sponsor);
        uint256 oppId = escrow.createOpportunity{ value: 5 ether }(
            SphereXBountyEscrow.OpportunityKind.BOUNTY,
            address(0),
            "TEIZA",
            5 ether,
            0,
            uint64(block.timestamp + 7 days),
            "Handle-Gated Bounty",
            "ipfs://gated"
        );

        // Unregistered wallet blocked
        vm.prank(amira);
        vm.expectRevert(SphereXBountyEscrow.HandleRequired.selector);
        escrow.submitWork(oppId, "https://github.com/amira/sub", keccak256("sub"));

        // Register handle and succeed
        vm.prank(amira);
        identity.registerHandle("amira-builder", "ipfs://profile");

        vm.prank(amira);
        escrow.submitWork(oppId, "https://github.com/amira/sub", keccak256("sub"));
        assertEq(escrow.getOpportunity(oppId).submissionCount, 1, "submitted with handle");
    }
}
