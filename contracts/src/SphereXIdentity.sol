// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20Minimal {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @title SphereXIdentity
/// @notice Sovereign `.teiza` handle registry with pure paid MYRC anti-Sybil fees (10 / 100 / 500 MYRC/yr),
///         reserved institutional names, sponsor/hackathon voucher codes, annual renewals,
///         and SSDID selective-disclosure tier attestations.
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

    uint64 public constant REGISTRATION_PERIOD = 365 days;
    uint64 public constant GRACE_PERIOD = 30 days;

    address public admin;
    address public feeToken; // address(0) disables fee collection until configured
    address public treasury;
    uint256 public price3Char = 500 ether;
    uint256 public price4Char = 100 ether;
    uint256 public price5PlusChar = 10 ether;

    uint256 public totalProfiles;
    uint256 public nextProjectId = 1;

    mapping(address => bool) public trustedIssuers;
    mapping(bytes32 => address) public handleOwner;
    mapping(bytes32 => uint64) public handleExpiry;
    mapping(bytes32 => bool) public reservedHandles;
    mapping(bytes32 => uint256) public voucherCredits;
    mapping(address => string) public primaryHandle;
    mapping(address => Profile) private _profiles;
    mapping(address => PortfolioProject[]) private _projects;

    event AdminTransferred(address indexed previousAdmin, address indexed newAdmin);
    event TrustedIssuerUpdated(address indexed issuer, bool allowed);
    event FeeConfigUpdated(
        address indexed feeToken,
        address indexed treasury,
        uint256 price3,
        uint256 price4,
        uint256 price5
    );
    event ReservedHandleUpdated(string handle, bool reserved);
    event HandleRegistered(address indexed owner, string handle, string didUri, string metadataUri);
    event HandleFeePaid(address indexed payer, string handle, uint256 feeAmount, uint64 expiresAt);
    event HandleRenewed(address indexed owner, string handle, uint256 feeAmount, uint64 newExpiry);
    event VoucherCreated(bytes32 indexed codeHash, uint256 maxUses);
    event VoucherRedeemed(
        address indexed payer,
        string handle,
        bytes32 indexed codeHash,
        uint64 expiresAt
    );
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
    error HandleReserved();
    error HandleAlreadyTaken();
    error HandleExpired();
    error FeeTransferFailed();
    error InvalidVoucher();
    error VoucherNotEligibleForShortHandle();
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
        treasury = msg.sender;
        trustedIssuers[msg.sender] = true;
        emit TrustedIssuerUpdated(msg.sender, true);

        // Reserve institutional & protocol handles against impersonation/squatting
        reservedHandles[keccak256("teiza")] = true;
        reservedHandles[keccak256("spherex")] = true;
        reservedHandles[keccak256("sovra")] = true;
        reservedHandles[keccak256("mydac")] = true;
        reservedHandles[keccak256("myrc")] = true;
        reservedHandles[keccak256("jpk")] = true;
        reservedHandles[keccak256("bnm")] = true;
        reservedHandles[keccak256("admin")] = true;
        reservedHandles[keccak256("root")] = true;
        reservedHandles[keccak256("support")] = true;
        reservedHandles[keccak256("official")] = true;
        reservedHandles[keccak256("treasury")] = true;
        reservedHandles[keccak256("foundation")] = true;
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

    function setFeeConfig(
        address _feeToken,
        address _treasury,
        uint256 _price3,
        uint256 _price4,
        uint256 _price5
    ) external onlyAdmin {
        if (_treasury == address(0)) revert ZeroAddress();
        feeToken = _feeToken;
        treasury = _treasury;
        price3Char = _price3;
        price4Char = _price4;
        price5PlusChar = _price5;
        emit FeeConfigUpdated(_feeToken, _treasury, _price3, _price4, _price5);
    }

    function setReservedHandle(string calldata handle, bool reserved) external onlyAdmin {
        if (!_isValidHandle(handle)) revert InvalidHandle();
        reservedHandles[keccak256(bytes(handle))] = reserved;
        emit ReservedHandleUpdated(handle, reserved);
    }

    function createVoucher(bytes32 codeHash, uint256 maxUses) external onlyAdmin {
        if (codeHash == bytes32(0)) revert InvalidVoucher();
        voucherCredits[codeHash] = maxUses;
        emit VoucherCreated(codeHash, maxUses);
    }

    function getHandlePrice(string calldata handle) public view returns (uint256) {
        if (feeToken == address(0)) return 0;
        uint256 len = bytes(handle).length;
        if (len == 3) return price3Char;
        if (len == 4) return price4Char;
        return price5PlusChar;
    }

    function isHandleAvailable(string calldata handle) external view returns (bool) {
        if (!_isValidHandle(handle)) return false;
        bytes32 h = keccak256(bytes(handle));
        if (reservedHandles[h]) return false;
        if (handleOwner[h] == address(0)) return true;
        uint64 exp = handleExpiry[h];
        return exp != 0 && block.timestamp > exp + GRACE_PERIOD;
    }

    function expiryOf(string calldata handle) external view returns (uint64) {
        return handleExpiry[keccak256(bytes(handle))];
    }

    /// @notice Register a unique `.teiza` handle (3–32 chars, lowercase `[a-z0-9-]`, no edge hyphens).
    ///         Collects tiered MYRC anti-Sybil fee when `feeToken` is configured.
    function registerHandle(string calldata handle, string calldata metadataUri) external {
        uint256 fee = getHandlePrice(handle);
        if (fee > 0) {
            bool ok = IERC20Minimal(feeToken).transferFrom(msg.sender, treasury, fee);
            if (!ok) revert FeeTransferFailed();
        }
        uint64 expiresAt = _registerInternal(msg.sender, handle, metadataUri);
        if (fee > 0) {
            emit HandleFeePaid(msg.sender, handle, fee, expiresAt);
        }
    }

    /// @notice Register a 5+ character `.teiza` handle for free using a sponsor/hackathon voucher code.
    function registerHandleWithVoucher(
        string calldata handle,
        string calldata metadataUri,
        string calldata voucherCode
    ) external {
        if (!_isValidHandle(handle)) revert InvalidHandle();
        if (bytes(handle).length < 5) revert VoucherNotEligibleForShortHandle();

        bytes32 codeHash = keccak256(bytes(voucherCode));
        uint256 remaining = voucherCredits[codeHash];
        if (remaining == 0) revert InvalidVoucher();

        voucherCredits[codeHash] = remaining - 1;
        uint64 expiresAt = _registerInternal(msg.sender, handle, metadataUri);
        emit VoucherRedeemed(msg.sender, handle, codeHash, expiresAt);
    }

    /// @notice Renew an active or grace-period `.teiza` handle for another 365 days.
    function renewHandle(string calldata handle) external {
        bytes32 h = keccak256(bytes(handle));
        if (handleOwner[h] != msg.sender) revert NotHandleOwner();

        uint64 currentExpiry = handleExpiry[h];
        if (currentExpiry != 0 && block.timestamp > currentExpiry + GRACE_PERIOD) {
            revert HandleExpired();
        }

        uint256 fee = getHandlePrice(handle);
        if (fee > 0) {
            bool ok = IERC20Minimal(feeToken).transferFrom(msg.sender, treasury, fee);
            if (!ok) revert FeeTransferFailed();
        }

        uint64 base = currentExpiry > block.timestamp ? currentExpiry : uint64(block.timestamp);
        uint64 newExpiry = base + REGISTRATION_PERIOD;
        handleExpiry[h] = newExpiry;
        _profiles[msg.sender].updatedAt = uint64(block.timestamp);

        emit HandleRenewed(msg.sender, handle, fee, newExpiry);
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
        uint64 exp = handleExpiry[h];
        if (exp != 0 && block.timestamp > exp + GRACE_PERIOD) revert HandleExpired();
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

    function _registerInternal(
        address owner,
        string calldata handle,
        string calldata metadataUri
    ) internal returns (uint64 expiresAt) {
        if (!_isValidHandle(handle)) revert InvalidHandle();
        bytes32 h = keccak256(bytes(handle));
        if (reservedHandles[h]) revert HandleReserved();

        address currentOwner = handleOwner[h];
        if (currentOwner != address(0)) {
            uint64 currentExpiry = handleExpiry[h];
            bool expired = currentExpiry != 0 && block.timestamp > currentExpiry + GRACE_PERIOD;
            if (!expired) revert HandleAlreadyTaken();

            // Reclaim expired handle cleanly from prior owner
            if (keccak256(bytes(primaryHandle[currentOwner])) == h) {
                delete primaryHandle[currentOwner];
                _profiles[currentOwner].handle = "";
                _profiles[currentOwner].updatedAt = uint64(block.timestamp);
            }
        }

        string memory existing = primaryHandle[owner];
        bool isNew = bytes(existing).length == 0;
        if (!isNew) {
            bytes32 oldHash = keccak256(bytes(existing));
            delete handleOwner[oldHash];
            delete handleExpiry[oldHash];
        } else {
            totalProfiles += 1;
        }

        expiresAt = uint64(block.timestamp) + REGISTRATION_PERIOD;
        handleOwner[h] = owner;
        handleExpiry[h] = expiresAt;
        primaryHandle[owner] = handle;

        Profile storage p = _profiles[owner];
        p.handle = handle;
        p.metadataUri = metadataUri;
        p.updatedAt = uint64(block.timestamp);

        emit HandleRegistered(owner, handle, string.concat("did:teiza:", handle), metadataUri);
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
