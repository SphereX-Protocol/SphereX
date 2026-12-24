// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SphereXCredentials
/// @notice ERC-5192 Soulbound Proof-of-Work Credentials for bounties, hackathons, grants, and verifications.
contract SphereXCredentials {
    enum CredentialKind {
        BOUNTY,
        HACKATHON,
        GRANT,
        VERIFICATION,
        CERTIFICATE,
        ACHIEVEMENT
    }

    struct Credential {
        uint256 id;
        address recipient;
        address issuer;
        CredentialKind kind;
        string title;
        uint256 refId;
        uint256 awardAmount;
        string assetSymbol;
        bytes32 proofHash;
        uint64 issuedAt;
    }

    string public constant name = "SphereX Proof-of-Work";
    string public constant symbol = "SX-POW";

    address public admin;
    uint256 public nextTokenId = 1;

    mapping(address => bool) public authorizedMinters;
    mapping(uint256 => address) private _owners;
    mapping(address => uint256) private _balances;
    mapping(address => uint256[]) private _ownedTokens;
    mapping(uint256 => Credential) private _credentials;
    mapping(uint256 => string) public tokenMetadataUri;
    mapping(uint256 => string) public issuerOrgOf;

    // ERC-5192 minimal soulbound event
    event Locked(uint256 tokenId);
    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event AuthorizedMinterUpdated(address indexed minter, bool allowed);
    event CredentialMinted(
        uint256 indexed tokenId,
        address indexed recipient,
        CredentialKind kind,
        uint256 indexed refId,
        uint256 awardAmount,
        string assetSymbol,
        string title
    );
    event CertificateIssued(
        uint256 indexed tokenId,
        address indexed recipient,
        string title,
        string issuerOrg,
        string metadataUri,
        bytes32 proofHash
    );
    event AchievementUnlocked(
        uint256 indexed tokenId,
        address indexed recipient,
        string title,
        string metadataUri
    );

    error Unauthorized();
    error ZeroAddress();
    error TokenDoesNotExist();
    error SoulboundTransferDisabled();

    modifier onlyAdmin() {
        if (msg.sender != admin) revert Unauthorized();
        _;
    }

    modifier onlyMinter() {
        if (!authorizedMinters[msg.sender] && msg.sender != admin) revert Unauthorized();
        _;
    }

    constructor() {
        admin = msg.sender;
        authorizedMinters[msg.sender] = true;
        emit AuthorizedMinterUpdated(msg.sender, true);
    }

    function setAuthorizedMinter(address minter, bool allowed) external onlyAdmin {
        if (minter == address(0)) revert ZeroAddress();
        authorizedMinters[minter] = allowed;
        emit AuthorizedMinterUpdated(minter, allowed);
    }

    function mintCredential(
        address recipient,
        CredentialKind kind,
        string calldata title,
        uint256 refId,
        uint256 awardAmount,
        string calldata assetSymbol,
        bytes32 proofHash
    ) external onlyMinter returns (uint256 tokenId) {
        if (recipient == address(0)) revert ZeroAddress();
        tokenId = nextTokenId;
        nextTokenId = tokenId + 1;

        _owners[tokenId] = recipient;
        _balances[recipient] += 1;
        _ownedTokens[recipient].push(tokenId);

        _credentials[tokenId] = Credential({
            id: tokenId,
            recipient: recipient,
            issuer: msg.sender,
            kind: kind,
            title: title,
            refId: refId,
            awardAmount: awardAmount,
            assetSymbol: assetSymbol,
            proofHash: proofHash,
            issuedAt: uint64(block.timestamp)
        });

        emit Transfer(address(0), recipient, tokenId);
        emit Locked(tokenId);
        emit CredentialMinted(tokenId, recipient, kind, refId, awardAmount, assetSymbol, title);
    }

    /// @notice Issue a verifiable Soulbound certificate backed by an IPFS metadata CID.
    function issueCertificate(
        address recipient,
        string calldata title,
        string calldata issuerOrg,
        string calldata metadataUri,
        bytes32 proofHash
    ) external onlyMinter returns (uint256 tokenId) {
        if (recipient == address(0)) revert ZeroAddress();
        tokenId = nextTokenId;
        nextTokenId = tokenId + 1;

        _owners[tokenId] = recipient;
        _balances[recipient] += 1;
        _ownedTokens[recipient].push(tokenId);
        tokenMetadataUri[tokenId] = metadataUri;
        issuerOrgOf[tokenId] = issuerOrg;

        _credentials[tokenId] = Credential({
            id: tokenId,
            recipient: recipient,
            issuer: msg.sender,
            kind: CredentialKind.CERTIFICATE,
            title: title,
            refId: tokenId,
            awardAmount: 0,
            assetSymbol: "CERT",
            proofHash: proofHash,
            issuedAt: uint64(block.timestamp)
        });

        emit Transfer(address(0), recipient, tokenId);
        emit Locked(tokenId);
        emit CertificateIssued(tokenId, recipient, title, issuerOrg, metadataUri, proofHash);
    }

    /// @notice Mint an unlocked milestone Achievement as a permanent ERC-5192 Soulbound token.
    function mintAchievement(
        address recipient,
        string calldata title,
        string calldata metadataUri,
        bytes32 proofHash
    ) external onlyMinter returns (uint256 tokenId) {
        if (recipient == address(0)) revert ZeroAddress();
        tokenId = nextTokenId;
        nextTokenId = tokenId + 1;

        _owners[tokenId] = recipient;
        _balances[recipient] += 1;
        _ownedTokens[recipient].push(tokenId);
        tokenMetadataUri[tokenId] = metadataUri;

        _credentials[tokenId] = Credential({
            id: tokenId,
            recipient: recipient,
            issuer: msg.sender,
            kind: CredentialKind.ACHIEVEMENT,
            title: title,
            refId: tokenId,
            awardAmount: 0,
            assetSymbol: "ACHV",
            proofHash: proofHash,
            issuedAt: uint64(block.timestamp)
        });

        emit Transfer(address(0), recipient, tokenId);
        emit Locked(tokenId);
        emit AchievementUnlocked(tokenId, recipient, title, metadataUri);
    }

    /// @notice ERC-5192: every issued credential is permanently locked to its recipient.
    function locked(uint256 tokenId) external view returns (bool) {
        if (_owners[tokenId] == address(0)) revert TokenDoesNotExist();
        return true;
    }

    function supportsInterface(bytes4 interfaceId) external pure returns (bool) {
        return interfaceId == 0x01ffc9a7 // ERC-165
            || interfaceId == 0x80ac58cd // ERC-721
            || interfaceId == 0xb45a3c0e; // ERC-5192
    }

    function balanceOf(address owner) external view returns (uint256) {
        if (owner == address(0)) revert ZeroAddress();
        return _balances[owner];
    }

    function ownerOf(uint256 tokenId) external view returns (address) {
        address owner = _owners[tokenId];
        if (owner == address(0)) revert TokenDoesNotExist();
        return owner;
    }

    function tokensOfOwner(address owner) external view returns (uint256[] memory) {
        return _ownedTokens[owner];
    }

    function getCredential(uint256 tokenId) external view returns (Credential memory) {
        if (_owners[tokenId] == address(0)) revert TokenDoesNotExist();
        return _credentials[tokenId];
    }

    // Explicitly block all transfers and approvals (non-transferable Soulbound enforcement)
    function approve(address, uint256) external pure {
        revert SoulboundTransferDisabled();
    }

    function setApprovalForAll(address, bool) external pure {
        revert SoulboundTransferDisabled();
    }

    function transferFrom(address, address, uint256) external pure {
        revert SoulboundTransferDisabled();
    }

    function safeTransferFrom(address, address, uint256) external pure {
        revert SoulboundTransferDisabled();
    }

    function safeTransferFrom(address, address, uint256, bytes calldata) external pure {
        revert SoulboundTransferDisabled();
    }
}
