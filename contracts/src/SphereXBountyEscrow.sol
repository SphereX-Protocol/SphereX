// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { ReentrancyGuard } from "./base/ReentrancyGuard.sol";
import { IERC20 } from "./base/MinimalERC20.sol";
import { SphereXIdentity } from "./SphereXIdentity.sol";
import { SphereXCredentials } from "./SphereXCredentials.sol";

/// @title SphereXBountyEscrow
/// @notice Zero-yield Ju'alah-compliant escrow for bounties, hackathons, and milestone grants on TEIZA.
/// @dev Prize pools remain strictly isolated with zero staking/DeFi yield and emit full AuditReceipts on payout.
contract SphereXBountyEscrow is ReentrancyGuard {
    enum OpportunityKind {
        BOUNTY,
        HACKATHON,
        GRANT
    }

    enum OpportunityStatus {
        OPEN,
        COMPLETED,
        CANCELLED
    }

    struct Opportunity {
        uint256 id;
        address sponsor;
        OpportunityKind kind;
        address asset; // address(0) = native TEIZA / TTT
        string assetSymbol;
        uint256 totalBudget;
        uint256 remainingBudget;
        uint8 minTier;
        uint64 deadline;
        OpportunityStatus status;
        string title;
        string metadataUri;
        uint256 submissionCount;
    }

    struct Submission {
        address builder;
        string submissionUri;
        bytes32 proofHash;
        uint64 submittedAt;
        bool awarded;
    }

    bool public constant isZeroYield = true;
    address public admin;
    bool public requireHandleToSubmit;
    SphereXIdentity public immutable identity;
    SphereXCredentials public immutable credentials;

    uint256 public nextOpportunityId = 1;
    mapping(uint256 => Opportunity) private _opportunities;
    mapping(uint256 => Submission[]) private _submissions;
    mapping(uint256 => mapping(address => bool)) public hasSubmitted;
    mapping(uint256 => mapping(address => uint256)) public submissionIndexPlusOne;

    event OpportunityCreated(
        uint256 indexed oppId,
        address indexed sponsor,
        OpportunityKind kind,
        address asset,
        string assetSymbol,
        uint256 totalBudget,
        uint8 minTier,
        uint64 deadline,
        string title
    );
    event WorkSubmitted(
        uint256 indexed oppId,
        address indexed builder,
        string submissionUri,
        bytes32 proofHash,
        uint64 submittedAt
    );
    event AuditReceipt(
        uint256 indexed oppId,
        address indexed sponsor,
        address indexed winner,
        address asset,
        string assetSymbol,
        uint256 amount,
        uint256 credentialId,
        uint64 timestamp
    );
    event OpportunityCompleted(uint256 indexed oppId, uint256 refundedRemainder);
    event OpportunityCancelled(uint256 indexed oppId, uint256 refundedAmount);
    event RequireHandleUpdated(bool required);

    error Unauthorized();
    error HandleRequired();
    error ZeroAddress();
    error InvalidBudget();
    error InvalidDeadline();
    error InvalidTier();
    error InvalidOpportunity();
    error NotSponsor();
    error OpportunityNotOpen();
    error DeadlinePassed();
    error TierRequirementNotMet(uint8 required, uint8 actual);
    error DuplicateSubmission();
    error ArrayLengthMismatch();
    error BudgetExceeded();
    error TransferFailed();
    error UnexpectedNativeValue();

    constructor(address identity_, address credentials_) {
        if (identity_ == address(0) || credentials_ == address(0)) revert ZeroAddress();
        admin = msg.sender;
        identity = SphereXIdentity(identity_);
        credentials = SphereXCredentials(credentials_);
    }

    function setRequireHandleToSubmit(bool required) external {
        if (msg.sender != admin) revert Unauthorized();
        requireHandleToSubmit = required;
        emit RequireHandleUpdated(required);
    }

    function createOpportunity(
        OpportunityKind kind,
        address asset,
        string calldata assetSymbol,
        uint256 totalBudget,
        uint8 minTier,
        uint64 deadline,
        string calldata title,
        string calldata metadataUri
    ) external payable nonReentrant returns (uint256 oppId) {
        if (totalBudget == 0) revert InvalidBudget();
        if (deadline <= block.timestamp) revert InvalidDeadline();
        if (minTier > 2) revert InvalidTier();

        if (asset == address(0)) {
            if (msg.value != totalBudget) revert InvalidBudget();
        } else {
            if (msg.value != 0) revert UnexpectedNativeValue();
            bool ok = IERC20(asset).transferFrom(msg.sender, address(this), totalBudget);
            if (!ok) revert TransferFailed();
        }

        oppId = nextOpportunityId;
        nextOpportunityId = oppId + 1;

        _opportunities[oppId] = Opportunity({
            id: oppId,
            sponsor: msg.sender,
            kind: kind,
            asset: asset,
            assetSymbol: assetSymbol,
            totalBudget: totalBudget,
            remainingBudget: totalBudget,
            minTier: minTier,
            deadline: deadline,
            status: OpportunityStatus.OPEN,
            title: title,
            metadataUri: metadataUri,
            submissionCount: 0
        });

        emit OpportunityCreated(
            oppId,
            msg.sender,
            kind,
            asset,
            assetSymbol,
            totalBudget,
            minTier,
            deadline,
            title
        );
    }

    function submitWork(
        uint256 oppId,
        string calldata submissionUri,
        bytes32 proofHash
    ) external {
        Opportunity storage opp = _opportunities[oppId];
        if (opp.id == 0) revert InvalidOpportunity();
        if (opp.status != OpportunityStatus.OPEN) revert OpportunityNotOpen();
        if (block.timestamp > opp.deadline) revert DeadlinePassed();
        if (requireHandleToSubmit && bytes(identity.primaryHandle(msg.sender)).length == 0) {
            revert HandleRequired();
        }

        uint8 actualTier = identity.tierOf(msg.sender);
        if (actualTier < opp.minTier) revert TierRequirementNotMet(opp.minTier, actualTier);
        if (hasSubmitted[oppId][msg.sender]) revert DuplicateSubmission();

        hasSubmitted[oppId][msg.sender] = true;
        _submissions[oppId].push(
            Submission({
                builder: msg.sender,
                submissionUri: submissionUri,
                proofHash: proofHash,
                submittedAt: uint64(block.timestamp),
                awarded: false
            })
        );
        submissionIndexPlusOne[oppId][msg.sender] = _submissions[oppId].length;
        opp.submissionCount += 1;

        emit WorkSubmitted(oppId, msg.sender, submissionUri, proofHash, uint64(block.timestamp));
    }

    /// @notice Atomically pays ranked winners, mints ERC-5192 Soulbound credentials, and emits AuditReceipts.
    function awardAndDistribute(
        uint256 oppId,
        address[] calldata winners,
        uint256[] calldata amounts,
        string[] calldata badgeTitles,
        bool markComplete
    ) external nonReentrant {
        Opportunity storage opp = _opportunities[oppId];
        if (opp.id == 0) revert InvalidOpportunity();
        if (msg.sender != opp.sponsor) revert NotSponsor();
        if (opp.status != OpportunityStatus.OPEN) revert OpportunityNotOpen();

        uint256 len = winners.length;
        if (len != amounts.length || len != badgeTitles.length) revert ArrayLengthMismatch();

        uint256 totalPayout = 0;
        for (uint256 i = 0; i < len; i++) {
            if (winners[i] == address(0)) revert ZeroAddress();
            totalPayout += amounts[i];
        }
        if (totalPayout > opp.remainingBudget) revert BudgetExceeded();

        opp.remainingBudget -= totalPayout;
        SphereXCredentials.CredentialKind credKind = _mapKind(opp.kind);

        for (uint256 i = 0; i < len; i++) {
            address winner = winners[i];
            uint256 amount = amounts[i];
            bytes32 proofHash = bytes32(0);

            uint256 idxPlus = submissionIndexPlusOne[oppId][winner];
            if (idxPlus > 0) {
                Submission storage sub = _submissions[oppId][idxPlus - 1];
                sub.awarded = true;
                proofHash = sub.proofHash;
            }

            if (amount > 0) {
                _payout(opp.asset, winner, amount);
            }

            uint256 credId = credentials.mintCredential(
                winner,
                credKind,
                badgeTitles[i],
                oppId,
                amount,
                opp.assetSymbol,
                proofHash
            );

            emit AuditReceipt(
                oppId,
                opp.sponsor,
                winner,
                opp.asset,
                opp.assetSymbol,
                amount,
                credId,
                uint64(block.timestamp)
            );
        }

        if (markComplete) {
            opp.status = OpportunityStatus.COMPLETED;
            uint256 remainder = opp.remainingBudget;
            opp.remainingBudget = 0;
            if (remainder > 0) {
                _payout(opp.asset, opp.sponsor, remainder);
            }
            emit OpportunityCompleted(oppId, remainder);
        }
    }

    function cancelAndRefund(uint256 oppId) external nonReentrant {
        Opportunity storage opp = _opportunities[oppId];
        if (opp.id == 0) revert InvalidOpportunity();
        if (msg.sender != opp.sponsor) revert NotSponsor();
        if (opp.status != OpportunityStatus.OPEN) revert OpportunityNotOpen();

        opp.status = OpportunityStatus.CANCELLED;
        uint256 refund = opp.remainingBudget;
        opp.remainingBudget = 0;

        if (refund > 0) {
            _payout(opp.asset, opp.sponsor, refund);
        }
        emit OpportunityCancelled(oppId, refund);
    }

    function getOpportunity(uint256 oppId) external view returns (Opportunity memory) {
        if (_opportunities[oppId].id == 0) revert InvalidOpportunity();
        return _opportunities[oppId];
    }

    function getSubmissions(uint256 oppId) external view returns (Submission[] memory) {
        return _submissions[oppId];
    }

    function _payout(address asset, address to, uint256 amount) internal {
        if (asset == address(0)) {
            (bool ok,) = payable(to).call{ value: amount }("");
            if (!ok) revert TransferFailed();
        } else {
            bool ok = IERC20(asset).transfer(to, amount);
            if (!ok) revert TransferFailed();
        }
    }

    function _mapKind(OpportunityKind k) internal pure returns (SphereXCredentials.CredentialKind) {
        if (k == OpportunityKind.HACKATHON) return SphereXCredentials.CredentialKind.HACKATHON;
        if (k == OpportunityKind.GRANT) return SphereXCredentials.CredentialKind.GRANT;
        return SphereXCredentials.CredentialKind.BOUNTY;
    }
}
