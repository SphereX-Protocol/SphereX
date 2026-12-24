// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SphereXIdentity
/// @notice Sovereign `.teiza` handle registry and SSDID selective-disclosure tier attestations.
/// @dev Zero raw PII is stored on-chain — only `bytes32 credentialCommitment` hashes signed by trusted issuers.
contract SphereXIdentity {
    struct Profile {
        string handle;
        string metadataUri;
        string avatarUri;
        uint8 tier; // 0 = Open Builder, 1 = Verified Talent (SSDID), 2 = SOVRA Consortium Ready
        bytes32 credentialCommitment;
        string issuerLabel;
        uint64 updatedAt;
    }

    struct PortfolioProject {
        uint256 id;
        string title;
        string metadataUri;
        address deployedContract;
        uint64 addedAt;
    }

    address public admin;
    uint256 public totalProfiles;
    uint256 public nextProjectId = 1;

    mapping(address => bool) public trustedIssuers;
    mapping(bytes32 => address) public handleOwner;
    mapping(address => string) public primaryHandle;
    mapping(address => Profile) private _profiles;
    mapping(address => PortfolioProject[]) private _projects;

    event AdminTransferred(address indexed previousAdmin, address indexed newAdmin);
    event TrustedIssuerUpdated(address indexed issuer, bool allowed);
    event HandleRegistered(address indexed owner, string handle, string didUri, string metadataUri);
    event ProfileUpdated(address indexed owner, string handle, string metadataUri);
    event AvatarUpdated(address indexed owner, string avatarUri);
    event PortfolioProjectAdded(
        address indexed owner,
        uint256 indexed projectId,
        string title,
        string metadataUri,
        address deployedContract
    );
    event HandleTransferred(address indexed from, address indexed to, string handle);
    event IdentityTierAttested(
        address indexed builder,
        uint8 tier,
        bytes32 indexed credentialCommitment,
        address indexed issuer,
        string issuerLabel
    );

    error Unauthorized();
    error ZeroAddress();
    error InvalidHandle();
    error HandleAlreadyTaken();
    error NotHandleOwner();
    error ProfileNotRegistered();
    error InvalidTier();
    error EmptyCommitment();

    modifier onlyAdmin() {
        if (msg.sender != admin) revert Unauthorized();
        _;
    }

    modifier onlyIssuer() {
        if (!trustedIssuers[msg.sender] && msg.sender != admin) revert Unauthorized();
        _;
    }

    constructor() {
        admin = msg.sender;
        trustedIssuers[msg.sender] = true;
        emit TrustedIssuerUpdated(msg.sender, true);
    }

    function transferAdmin(address newAdmin) external onlyAdmin {
        if (newAdmin == address(0)) revert ZeroAddress();
        address prev = admin;
        admin = newAdmin;
        emit AdminTransferred(prev, newAdmin);
    }

    function setTrustedIssuer(address issuer, bool allowed) external onlyAdmin {
        if (issuer == address(0)) revert ZeroAddress();
        trustedIssuers[issuer] = allowed;
        emit TrustedIssuerUpdated(issuer, allowed);
    }

    /// @notice Register a unique `.teiza` handle (3–32 chars, lowercase `[a-z0-9-]`, no edge hyphens).
    function registerHandle(string calldata handle, string calldata metadataUri) external {
        if (!_isValidHandle(handle)) revert InvalidHandle();
        bytes32 h = keccak256(bytes(handle));
        if (handleOwner[h] != address(0)) revert HandleAlreadyTaken();

        string memory existing = primaryHandle[msg.sender];
        bool isNew = bytes(existing).length == 0;
        if (!isNew) {
            delete handleOwner[keccak256(bytes(existing))];
        } else {
            totalProfiles += 1;
        }

        handleOwner[h] = msg.sender;
        primaryHandle[msg.sender] = handle;

        Profile storage p = _profiles[msg.sender];
        p.handle = handle;
        p.metadataUri = metadataUri;
        p.updatedAt = uint64(block.timestamp);

        emit HandleRegistered(msg.sender, handle, string.concat("did:teiza:", handle), metadataUri);
    }

    function updateProfile(string calldata metadataUri) external {
        string memory handle = primaryHandle[msg.sender];
        if (bytes(handle).length == 0) revert ProfileNotRegistered();

        Profile storage p = _profiles[msg.sender];
        p.metadataUri = metadataUri;
        p.updatedAt = uint64(block.timestamp);

        emit ProfileUpdated(msg.sender, handle, metadataUri);
    }

    /// @notice Anchor an IPFS or HTTPS PFP avatar URI to the caller's sovereign profile.
    function setAvatar(string calldata avatarUri) external {
        if (bytes(primaryHandle[msg.sender]).length == 0) revert ProfileNotRegistered();

        Profile storage p = _profiles[msg.sender];
        p.avatarUri = avatarUri;
        p.updatedAt = uint64(block.timestamp);

        emit AvatarUpdated(msg.sender, avatarUri);
    }

    /// @notice Anchor a shipped portfolio project (IPFS metadata CID + optional TEIZA contract) on-chain.
    function addProject(
        string calldata title,
        string calldata metadataUri,
        address deployedContract
    ) external returns (uint256 projectId) {
        if (bytes(primaryHandle[msg.sender]).length == 0) revert ProfileNotRegistered();

        projectId = nextProjectId;
        nextProjectId = projectId + 1;

        _projects[msg.sender].push(
            PortfolioProject({
                id: projectId,
                title: title,
                metadataUri: metadataUri,
                deployedContract: deployedContract,
                addedAt: uint64(block.timestamp)
            })
        );

        _profiles[msg.sender].updatedAt = uint64(block.timestamp);

        emit PortfolioProjectAdded(msg.sender, projectId, title, metadataUri, deployedContract);
    }

    function getProjects(address user) external view returns (PortfolioProject[] memory) {
        return _projects[user];
    }

    function transferHandle(string calldata handle, address to) external {
        if (to == address(0)) revert ZeroAddress();
        bytes32 h = keccak256(bytes(handle));
        if (handleOwner[h] != msg.sender) revert NotHandleOwner();
        if (bytes(primaryHandle[to]).length != 0) revert HandleAlreadyTaken();

        handleOwner[h] = to;
        delete primaryHandle[msg.sender];
        primaryHandle[to] = handle;

        Profile storage src = _profiles[msg.sender];
        Profile storage dst = _profiles[to];

        dst.handle = handle;
        dst.metadataUri = src.metadataUri;
        dst.updatedAt = uint64(block.timestamp);

        // Compliance tier and SSDID commitment remain bound to the original attested wallet.
        src.handle = "";
        src.updatedAt = uint64(block.timestamp);

        emit HandleTransferred(msg.sender, to, handle);
    }

    /// @notice Issue a privacy-preserving SSDID selective-disclosure tier attestation.
    /// @dev Only stores the cryptographic commitment hash — never raw identity documents.
    function attestTier(
        address builder,
        uint8 tier,
        bytes32 credentialCommitment,
        string calldata issuerLabel
    ) external onlyIssuer {
        if (builder == address(0)) revert ZeroAddress();
        if (tier > 2) revert InvalidTier();
        if (tier > 0 && credentialCommitment == bytes32(0)) revert EmptyCommitment();

        Profile storage p = _profiles[builder];
        p.tier = tier;
        p.credentialCommitment = credentialCommitment;
        p.issuerLabel = issuerLabel;
        p.updatedAt = uint64(block.timestamp);

        emit IdentityTierAttested(builder, tier, credentialCommitment, msg.sender, issuerLabel);
    }

    function resolveHandle(string calldata handle) external view returns (address) {
        return handleOwner[keccak256(bytes(handle))];
    }

    function didOf(address user) external view returns (string memory) {
        string memory handle = primaryHandle[user];
        if (bytes(handle).length == 0) return "";
        return string.concat("did:teiza:", handle);
    }

    function getProfile(address user) external view returns (Profile memory) {
        return _profiles[user];
    }

    function tierOf(address user) external view returns (uint8) {
        return _profiles[user].tier;
    }

    function _isValidHandle(string calldata handle) internal pure returns (bool) {
        bytes calldata b = bytes(handle);
        uint256 len = b.length;
        if (len < 3 || len > 32) return false;
        if (b[0] == 0x2d || b[len - 1] == 0x2d) return false; // '-'

        for (uint256 i = 0; i < len; i++) {
            bytes1 c = b[i];
            bool isLower = (c >= 0x61 && c <= 0x7a); // a-z
            bool isDigit = (c >= 0x30 && c <= 0x39); // 0-9
            bool isHyphen = (c == 0x2d); // '-'
            if (!isLower && !isDigit && !isHyphen) return false;
        }
        return true;
    }
}
