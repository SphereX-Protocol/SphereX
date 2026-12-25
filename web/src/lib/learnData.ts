import type { CertificateCategory } from "./types";

export type LearnCategory =
  | "Fundamentals"
  | "Engineering"
  | "Shariah & Finance"
  | "KOL & Growth";

export const LEARN_CATEGORIES: LearnCategory[] = [
  "Fundamentals",
  "Engineering",
  "Shariah & Finance",
  "KOL & Growth",
];

export interface LearnLessonSection {
  heading: string;
  body: string;
  code?: {
    label: string;
    snippet: string;
  };
  tip?: string;
}

export interface LearnLesson {
  id: string;
  title: string;
  readTimeMin: number;
  summary: string;
  sections: LearnLessonSection[];
  takeaways: string[];
}

export interface LearnQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearnTrack {
  slug: string;
  title: string;
  subtitle: string;
  category: LearnCategory;
  level: "Beginner" | "Intermediate" | "All Levels";
  durationMin: number;
  xp: number;
  roles: string[];
  issuerName: string;
  certificateTitle: string;
  certificateCategory: CertificateCategory;
  certificateDescription: string;
  nextOpportunityId: string;
  proofPrompt: string;
  lessons: LearnLesson[];
  quiz: LearnQuizQuestion[];
}

export const LEARN_TRACKS: LearnTrack[] = [
  {
    slug: "teiza-101",
    title: "Web3 & TEIZA 101",
    subtitle:
      "Plain-English intro to wallets, L2 NEXA vs L3 SOVRA, .teiza identity, and earning your first Proof-of-Work badge.",
    category: "Fundamentals",
    level: "Beginner",
    durationMin: 15,
    xp: 150,
    roles: ["All Builders", "Students", "Non-Dev"],
    issuerName: "TEIZA Foundation",
    certificateTitle: "TEIZA Ecosystem & Sovereign Identity Fundamentals",
    certificateCategory: "Certification",
    certificateDescription:
      "Completed interactive fundamentals covering TEIZA's L2/L3 architecture, wallet setup on Chain ID 36854461, .teiza DIDs, and SSDID selective disclosure.",
    nextOpportunityId: "opp-my-tj-hack",
    proofPrompt: "Optional: share your .teiza handle goal or what you want to build on TEIZA.",
    lessons: [
      {
        id: "t101-l1",
        title: "L2 NEXA vs L3 SOVRA in Plain English",
        readTimeMin: 5,
        summary:
          "Why TEIZA separates open public innovation (NEXA) from regulated institutional settlement (SOVRA).",
        sections: [
          {
            heading: "Two Layers Working Together",
            body: "Most blockchains force banks, governments, and indie hackathon builders to share the exact same rules. TEIZA splits this cleanly into an Ethereum-aligned stack anchored to L1 Ethereum via ZK proofs, connected by L0 CCIP interoperability.",
          },
          {
            heading: "TEIZA NEXA (Layer 2 · Permissionless)",
            body: "NEXA is a public zkEVM rollup where anyone can deploy apps, join hackathons, claim a .teiza passport, and earn bounties with the native TEIZA token. Think of it as the open builder playground.",
          },
          {
            heading: "TEIZA SOVRA (Layer 3 · Sovereign & Permissioned)",
            body: "SOVRA is built for regulated institutions, banks, and national digital trade corridors (like Malaysia–Tajikistan with IT Park Dushanbe). It uses IBFT 2.0 consensus for under-3-second finality, in-country data residency, and read-only audit nodes for regulators — with no mandatory staking or speculative yield.",
            tip: "You always start on NEXA (Tier 0 Open). Upgrade into SOVRA opportunities only when you choose to apply for consortium-gated RFPs.",
          },
        ],
        takeaways: [
          "L2 TEIZA NEXA is open and permissionless for all builders.",
          "L3 TEIZA SOVRA adds IBFT 2.0 (<3s finality), data residency, and read-only audit nodes.",
          "Both layers anchor security back to Ethereum (L1) and connect via CCIP (L0).",
        ],
      },
      {
        id: "t101-l2",
        title: "Wallets, TTT Gas & Claiming Your .teiza Handle",
        readTimeMin: 5,
        summary:
          "How to safely connect a wallet, add TEIZA Devnet, and turn a long 0x address into a human-readable identity.",
        sections: [
          {
            heading: "Your Wallet Is Your Universal Login",
            body: "Unlike email/password logins that belong to a single platform, a Web3 wallet (like MetaMask or Rabby) works across every TEIZA app. Inside SphereX, you can also explore everything risk-free with Demo / Watch Mode before installing a wallet.",
          },
          {
            heading: "TEIZA Devnet Parameters",
            body: "Gas fees on TEIZA Devnet use the free test token TTT. You can add the network in one click from /docs or enter these parameters manually in your wallet.",
            code: {
              label: "TEIZA Devnet RPC Config",
              snippet: `Network Name: TEIZA Devnet
Chain ID:     36854461 (0x23257bd)
RPC URL:      https://rpc.devnet.teiza.com
Currency:     TTT
Explorer:     https://explorer.devnet.teiza.com`,
            },
          },
          {
            heading: "Claiming yourname.teiza",
            body: "SphereXIdentity.sol maps a memorable handle like amira.teiza to a W3C decentralized identifier (did:teiza:amira). Your avatar, bio, and project links are pinned to IPFS using content-addressed CIDv1 hashes.",
          },
        ],
        takeaways: [
          "TEIZA Devnet runs on Chain ID 36854461 with test currency TTT.",
          "A .teiza handle maps directly to did:teiza:<handle> on-chain.",
          "Never share your wallet seed phrase — SphereX only asks for SIWE signatures.",
        ],
      },
      {
        id: "t101-l3",
        title: "Proof-of-Work Credentials & SSDID Privacy",
        readTimeMin: 5,
        summary:
          "How progressive identity tiers protect your privacy while unlocking higher-value bounties and RFPs.",
        sections: [
          {
            heading: "Why Zero PII On-Chain Matters",
            body: "Blockchains are permanent ledgers. Uploading a passport scan or ID card directly on-chain would be dangerous. SphereX uses SSDID selective disclosure: trusted issuers verify your details off-chain and write only a 32-byte keccak256 commitment hash on-chain.",
          },
          {
            heading: "The Three Progressive Tiers",
            body: "Tier 0 (Open) needs zero verification and unlocks public NEXA bounties and hackathons. Tier 1 (SSDID Verified) is attested by an ecosystem partner such as a university or IT Park. Tier 2 (SOVRA Ready) opens regulated enterprise RFPs and security audits.",
            tip: "Every completed bounty, hackathon, or Learn track mints a permanently locked ERC-5192 Soulbound credential — nobody can buy or fake your reputation.",
          },
        ],
        takeaways: [
          "0 bytes of raw personal documents (PII) ever touch the blockchain.",
          "Only a bytes32 keccak256 commitment hash is stored for Tier 1 & Tier 2.",
          "ERC-5192 Soulbound credentials permanently prove your real achievements.",
        ],
      },
    ],
    quiz: [
      {
        id: "t101-q1",
        prompt: "Which TEIZA layer is designed for permissionless public builders and hackathons?",
        options: [
          "TEIZA NEXA (Layer 2 zkEVM)",
          "TEIZA SOVRA (Layer 3 permissioned)",
          "Read-Only Audit Node",
          "Offline SQLite Cache",
        ],
        correctIndex: 0,
        explanation:
          "TEIZA NEXA is the permissionless L2 zkEVM rollup for open innovation, while SOVRA is the permissioned L3 for regulated institutions.",
      },
      {
        id: "t101-q2",
        prompt: "What is the Chain ID of TEIZA Devnet?",
        options: ["1", "11155111", "36854461", "42161"],
        correctIndex: 2,
        explanation:
          "TEIZA Devnet runs on Chain ID 36854461 (hex 0x23257bd) with native test gas token TTT.",
      },
      {
        id: "t101-q3",
        prompt: "What personal data is written on-chain when you get Tier 1 or Tier 2 SSDID attested?",
        options: [
          "A full PDF of your passport",
          "Your home address and phone number",
          "Only a bytes32 keccak256 commitment hash (0 bytes of raw PII)",
          "Your bank account statement",
        ],
        correctIndex: 2,
        explanation:
          "SSDID selective disclosure keeps all raw documents strictly off-chain and anchors only a cryptographic bytes32 commitment on SphereXIdentity.sol.",
      },
      {
        id: "t101-q4",
        prompt: "What makes ERC-5192 Soulbound credentials trustworthy to sponsors?",
        options: [
          "They can be resold on NFT marketplaces",
          "They are permanently locked to the earner's wallet and cannot be transferred",
          "They expire every 24 hours",
          "They earn 20% staking yield",
        ],
        correctIndex: 1,
        explanation:
          "ERC-5192 Soulbound tokens explicitly revert transfers, proving that the holder genuinely earned every badge and certificate.",
      },
    ],
  },
  {
    slug: "solidity-zkevm",
    title: "Solidity & TEIZA zkEVM Lab",
    subtitle:
      "Write, test, and deploy zero-yield Ju'alah escrow and ERC-5192 Soulbound contracts with Foundry on TEIZA Devnet.",
    category: "Engineering",
    level: "Intermediate",
    durationMin: 35,
    xp: 250,
    roles: ["Engineer", "Security"],
    issuerName: "Malaysia Blockchain Consortium",
    certificateTitle: "TEIZA Solidity & zkEVM Developer Bootcamp",
    certificateCategory: "Bootcamp",
    certificateDescription:
      "Verified technical mastery of Foundry testing, zero-yield Ju'alah escrow security, ERC-5192 Soulbound locking, and TEIZA Devnet deployments.",
    nextOpportunityId: "opp-nexa-cli",
    proofPrompt: "Optional: paste your GitHub repo or deployed TEIZA Devnet contract address.",
    lessons: [
      {
        id: "sol-l1",
        title: "Foundry Setup for TEIZA Devnet",
        readTimeMin: 10,
        summary:
          "Run the SphereX contract test suite locally and broadcast a deployment to Chain 36854461.",
        sections: [
          {
            heading: "Zero-Dependency Contract Architecture",
            body: "SphereX keeps its Solidity 0.8.24 suite minimal and easy to audit with zero external library bloat: SphereXIdentity.sol, SphereXCredentials.sol, and SphereXBountyEscrow.sol.",
          },
          {
            heading: "Compile, Test & Deploy Commands",
            body: "Use Foundry's forge runner to verify all 20 unit and invariant tests before broadcasting to the TEIZA Devnet RPC.",
            code: {
              label: "Terminal · Foundry CLI",
              snippet: `cd contracts
forge test -vv
forge script script/DeploySphereX.s.sol:DeploySphereX \\
  --rpc-url https://rpc.devnet.teiza.com \\
  --broadcast`,
            },
            tip: "Always inspect deployed transactions and verified source code on explorer.devnet.teiza.com (Blockscout).",
          },
        ],
        takeaways: [
          "Always run forge test -vv locally before deploying to TEIZA Devnet.",
          "Specify --rpc-url https://rpc.devnet.teiza.com for Chain ID 36854461.",
          "Keep contract dependencies minimal to shrink attack surface and audit cost.",
        ],
      },
      {
        id: "sol-l2",
        title: "Zero-Yield Ju'alah Escrow Patterns",
        readTimeMin: 12,
        summary:
          "Implement checks-effects-interactions, reentrancy guards, and strict zero-yield flags in bounty escrows.",
        sections: [
          {
            heading: "Enforcing Strict Segregation",
            body: "In SphereXBountyEscrow.sol, every pool sets isZeroYield = true and stores exact remainingBudget accounting. Funds are never deposited into lending protocols or staking pools.",
          },
          {
            heading: "Reentrancy-Safe Cancellation & Payouts",
            body: "Always update state balances BEFORE transferring native TTT or ERC-20 tokens (MYRC/USDC), and wrap external value transfers with nonReentrant.",
            code: {
              label: "Solidity · Safe Refund Pattern",
              snippet: `function cancelAndRefund(uint256 oppId) external nonReentrant {
    Opportunity storage opp = opportunities[oppId];
    require(msg.sender == opp.sponsor, "Not sponsor");
    require(opp.status == Status.Open, "Not open");

    uint256 refund = opp.remainingBudget;
    // Effects before interactions
    opp.remainingBudget = 0;
    opp.status = Status.Cancelled;

    _payout(opp.asset, opp.sponsor, refund);
}`,
            },
          },
        ],
        takeaways: [
          "Zero-yield escrow enforces isZeroYield = true with zero DeFi routing.",
          "Zero out state balances before calling external transfers (CEI pattern).",
          "Emit structured AuditReceipt events for read-only SOVRA audit nodes.",
        ],
      },
      {
        id: "sol-l3",
        title: "ERC-5192 Soulbound Credentials",
        readTimeMin: 13,
        summary:
          "Lock tokens permanently on mint and expose the ERC-5192 locked() interface for universal verifier support.",
        sections: [
          {
            heading: "Minimal Non-Transferable Standard",
            body: "ERC-5192 (interface ID 0xb45a3c0e) extends ERC-721 with a locked(uint256 tokenId) view function and a Locked event. Verifiers can check token permanence in a single read call.",
            code: {
              label: "Solidity · Locking Transfers",
              snippet: `error SoulboundTransferDisabled();

function locked(uint256) external pure returns (bool) {
    return true;
}

function transferFrom(address, address, uint256) public pure {
    revert SoulboundTransferDisabled();
}`,
            },
            tip: "Remember to block approve() and setApprovalForAll() as well so wallets and marketplaces never offer bogus listing buttons.",
          },
        ],
        takeaways: [
          "ERC-5192 uses interface ID 0xb45a3c0e and returns true from locked(tokenId).",
          "Revert transferFrom, safeTransferFrom, approve, and setApprovalForAll.",
          "Pair minting atomically with escrow payouts so winners get funds + proof in one tx.",
        ],
      },
    ],
    quiz: [
      {
        id: "sol-q1",
        prompt: "In cancelAndRefund(), why do we set opp.remainingBudget = 0 BEFORE calling _payout()?",
        options: [
          "To save gas on Solidity 0.8.24",
          "To prevent reentrancy attacks (Checks-Effects-Interactions pattern)",
          "Because ERC-20 transfers require zero balance first",
          "To emit a smaller event payload",
        ],
        correctIndex: 1,
        explanation:
          "Updating state before making external calls ensures a malicious receiver cannot re-enter and withdraw the same refund twice.",
      },
      {
        id: "sol-q2",
        prompt: "What is the ERC-165 interface ID for ERC-5192 Soulbound tokens?",
        options: ["0x80ac58cd", "0x01ffc9a7", "0xb45a3c0e", "0xdeadbeef"],
        correctIndex: 2,
        explanation:
          "0xb45a3c0e is the standard ERC-5192 Minimal Soulbound NFT interface ID implemented in SphereXCredentials.sol.",
      },
      {
        id: "sol-q3",
        prompt: "Which command runs the Foundry test suite with verbose traces?",
        options: ["npm run forge", "forge test -vv", "solc --run", "cast call --all"],
        correctIndex: 1,
        explanation:
          "Running `forge test -vv` inside `contracts/` executes unit and security tests while printing logs and failure traces.",
      },
      {
        id: "sol-q4",
        prompt: "Why does SphereXBountyEscrow enforce isZeroYield = true?",
        options: [
          "To comply with zero-yield Shariah Ju'alah rules for MYRC and institutional sponsors",
          "Because Solidity cannot calculate percentages",
          "To prevent builders from withdrawing prizes",
          "To disable Blockscout indexing",
        ],
        correctIndex: 0,
        explanation:
          "Keeping escrowed rewards strictly isolated with 0% speculative yield makes SphereX natively Shariah-compliant and procurement-ready.",
      },
    ],
  },
  {
    slug: "shariah-jualah-myrc",
    title: "Shariah Ju'alah, MYRC & MyDAC",
    subtitle:
      "Understand why zero-yield reward contracts, Shariah-certified MYRC stablecoins, and MyDAC enable compliant Web3 talent markets.",
    category: "Shariah & Finance",
    level: "All Levels",
    durationMin: 20,
    xp: 200,
    roles: ["Shariah & Legal", "BD & Ops", "Sponsor"],
    issuerName: "BLOX Digital · MyDAC",
    certificateTitle: "Shariah Ju'alah & Sovereign Settlement Specialist",
    certificateCategory: "Certification",
    certificateDescription:
      "Demonstrated fluency in zero-yield Ju'alah escrow structures, MYRC & MyDAC sovereign rail principles, and audit-ready compliance reporting.",
    nextOpportunityId: "opp-myrc-sdk",
    proofPrompt: "Optional: note a Shariah-compliant bounty or RFP use case for your organization.",
    lessons: [
      {
        id: "sh-l1",
        title: "Why Ju'alah Fits Web3 Bounties & Hackathons",
        readTimeMin: 6,
        summary:
          "Mapping classic Islamic commercial jurisprudence directly onto smart contract escrow logic.",
        sections: [
          {
            heading: "Reward-for-Deliverable (Ju'alah)",
            body: "In Islamic commercial law, Ju'alah is a unilateral promise where a sponsor announces a clear reward for completing a specified task or deliverable. Anyone eligible may attempt it, and payment becomes due only when the milestone is achieved.",
          },
          {
            heading: "Avoiding Prohibited Uncertainty & Yield",
            body: "Conventional DeFi bounty tools sometimes park idle sponsor treasuries in interest-bearing lending pools. SphereX eliminates riba risk completely: escrowed balances stay segregated at 0% yield until awarded or refunded.",
          },
        ],
        takeaways: [
          "Ju'alah cleanly matches open bounties, hackathons, and milestone grants.",
          "Locked sponsor funds must never earn speculative DeFi or staking yield.",
          "Clear deliverables and judging criteria reduce ambiguity (gharar).",
        ],
      },
      {
        id: "sh-l2",
        title: "Inside MYRC & MyDAC Sovereign Rails",
        readTimeMin: 7,
        summary:
          "How Shariah-certified digital ringgit rails and MyDAC ecosystem governance streamline cross-border payouts.",
        sections: [
          {
            heading: "Programmable Settlement with MYRC",
            body: "MYRC is a Shariah-certified, ringgit-backed stablecoin by BLOX Digital. Combined with TEIZA's sub-3-second finality, Malaysian and regional sponsors can settle contributor rewards directly in local-currency-denominated digital cash.",
          },
          {
            heading: "MyDAC & Consortium Alignment",
            body: "Working alongside Malaysia Blockchain Consortium, Finran Group, MyDAC, and IT Park Dushanbe, TEIZA enables sovereign digital asset adoption with transparent oversight across ASEAN and Central Asia.",
            tip: "SphereX also supports native TEIZA and global USDC pools so cross-border teams get instant multi-asset flexibility.",
          },
        ],
        takeaways: [
          "MYRC brings ringgit-denominated Shariah-certified settlement to Web3 bounties.",
          "Sub-3-second finality removes multi-week international wire delays.",
          "Ecosystem alignment across BLOX, MyDAC, MBC, and IT Park Dushanbe builds institutional trust.",
        ],
      },
      {
        id: "sh-l3",
        title: "Institutional Audits Without On-Chain PII",
        readTimeMin: 7,
        summary:
          "Exporting CSV/JSON AuditReceipts for finance, legal, and Shariah committees while respecting builder privacy.",
        sections: [
          {
            heading: "Read-Only Audit Node Design",
            body: "Every payout on SphereX emits a structured AuditReceipt capturing the opportunity ID, sponsor address, winner handle, asset, amount, Soulbound token ID, and proof hash — mirroring TEIZA SOVRA read-only audit nodes.",
          },
          {
            heading: "Finance & Shariah Reconciliation",
            body: "Inside the Sponsor Console (/app?tab=sponsor), organizers export receipts as JSON or CSV in one click, giving auditors deterministic proof of who was paid, why, and when — without exposing personal documents publicly.",
          },
        ],
        takeaways: [
          "Every settled reward creates a permanent AuditReceipt record.",
          "Finance teams can export receipts as JSON or CSV directly from /app?tab=sponsor.",
          "SSDID commitments + AuditReceipts balance privacy with full institutional accountability.",
        ],
      },
    ],
    quiz: [
      {
        id: "sh-q1",
        prompt: "What does a Ju'alah contract represent in Islamic commercial jurisprudence?",
        options: [
          "A leveraged margin loan",
          "A reward-for-deliverable promise matching bounties and hackathons",
          "A random lottery payout",
          "An auto-compounding yield vault",
        ],
        correctIndex: 1,
        explanation:
          "Ju'alah is an open promise of a defined reward upon completing a specified deliverable — making it ideal for Web3 bounties and hackathons.",
      },
      {
        id: "sh-q2",
        prompt: "Which asset provides Shariah-certified ringgit-backed settlement inside SphereX?",
        options: ["MYRC", "DOGE", "SHIB", "USDT-Lend"],
        correctIndex: 0,
        explanation:
          "MYRC (by BLOX Digital) is a Shariah-certified ringgit-backed stablecoin supported natively alongside TEIZA and USDC.",
      },
      {
        id: "sh-q3",
        prompt: "What do sponsors export after paying out winners to satisfy finance and Shariah reviewers?",
        options: [
          "Private wallet seed phrases",
          "Structured CSV / JSON AuditReceipts",
          "Unencrypted passport ZIP archives",
          "Temporary screenshots",
        ],
        correctIndex: 1,
        explanation:
          "AuditReceipt records contain payout amount, asset, winner handle, Soulbound token ID, and proof hash — exportable as CSV or JSON.",
      },
      {
        id: "sh-q4",
        prompt: "How much speculative DeFi yield do locked Ju'alah prize pools generate in SphereX?",
        options: ["0% (strictly zero-yield)", "4% APR", "12% APY", "Variable staking yield"],
        correctIndex: 0,
        explanation:
          "SphereX enforces strict 0% yield segregation so sponsors remain fully aligned with Shariah and ethical governance requirements.",
      },
    ],
  },
  {
    slug: "kol-growth",
    title: "Marketing, KOL & Growth",
    subtitle:
      "Turn sovereign blockchain tech into high-signal threads, videos, research briefs, and winning non-dev bounty submissions.",
    category: "KOL & Growth",
    level: "Beginner",
    durationMin: 20,
    xp: 180,
    roles: ["Marketing & KOL", "Content & Research", "Community & Growth", "Designer"],
    issuerName: "SphereX Corridor Guild",
    certificateTitle: "TEIZA Marketing, KOL & Growth Certification",
    certificateCategory: "Certification",
    certificateDescription:
      "Certified in translating TEIZA sovereign infrastructure into accurate, high-signal educational content, research, and corridor campaigns.",
    nextOpportunityId: "opp-kol-corridor",
    proofPrompt: "Optional: paste a draft thread URL, video outline, or campaign idea.",
    lessons: [
      {
        id: "kol-l1",
        title: "Translating TEIZA Into High-Signal Stories",
        readTimeMin: 6,
        summary:
          "Skip hype slogans — explain real problems like cross-border settlement, zero-yield escrow, and data residency clearly.",
        sections: [
          {
            heading: "Lead With the Real-World Problem",
            body: "Most readers don't care about consensus acronyms until they see the outcome. Instead of starting with 'IBFT 2.0 zkEVM', start with: 'How do Malaysian and Tajik builders get paid in under 3 seconds without exposing personal IDs on-chain?'",
          },
          {
            heading: "Fact-Check Every Claim",
            body: "Top KOL and Research bounties reward accuracy. Verify Chain ID (36854461), official partner names (TEIZA Foundation, BLOX · MYRC, MyDAC, IT Park Dushanbe, MBC), and link directly to live demos or /docs.",
            tip: "Simple comparison tables and 3-step diagrams consistently outperform walls of text on X, LinkedIn, and YouTube.",
          },
        ],
        takeaways: [
          "Always open with a concrete real-world problem before diving into architecture.",
          "Cross-check numbers, Chain IDs, and partner names against /docs and TEIZA GitBook.",
          "Visuals and plain-English analogies drive far higher saves and shares.",
        ],
      },
      {
        id: "kol-l2",
        title: "Winning KOL, Design & Research Bounties",
        readTimeMin: 7,
        summary:
          "How sponsors score non-technical submissions on SphereX Earn and how to stand out from generic AI copy.",
        sections: [
          {
            heading: "Read Judging Criteria Before Creating",
            body: "Every listing page (/earn/[id]) shows exact prize tiers, required deliverables, judging weights, and sponsor bio. Structure your submission directly around those rubric points so judges can score your work quickly.",
          },
          {
            heading: "Show Proof, Not Just Promises",
            body: "Link the live published thread, short-form video, Figma deck, or PDF report, and write a concise 3-line summary highlighting engagement, key insight, or original angle. Avoid generic filler.",
          },
        ],
        takeaways: [
          "Map your deliverable directly to each item in the listing's Judging Criteria.",
          "Include live public URLs (X, YouTube, Figma, Notion, or IPFS CID).",
          "Original benchmarks, interviews, and clean visuals beat generic summaries.",
        ],
      },
      {
        id: "kol-l3",
        title: "Turning Content Into a Verifiable Portfolio",
        readTimeMin: 7,
        summary:
          "Use your .teiza public resume, achievements, endorsements, and Hire Me availability to win recurring retainers.",
        sections: [
          {
            heading: "Proof-of-Work Beats Cold DMs",
            body: "Sponsors hire creators they can verify. Every bounty you win and Learn track you complete adds locked Soulbound badges and shareable /verify/[certId] certificates straight onto your /u/[handle] resume.",
          },
          {
            heading: "Activate Direct Ju'alah Briefs",
            body: "Set your category (KOL, Content & Research, Community & Growth, or Designer), mark your availability as Available, and ask collaborators to leave signed skill endorsements. Sponsors can then send private Hire Me proposals directly from your profile.",
          },
        ],
        takeaways: [
          "Keep your /u/[handle] portfolio updated with best threads, decks, and metrics.",
          "Verified certificates boost both your Reputation Score (0–1000) and sponsor trust.",
          "Signed peer endorsements unlock the Trusted by Peers achievement.",
        ],
      },
    ],
    quiz: [
      {
        id: "kol-q1",
        prompt: "What makes an educational Web3 thread or video outperform generic hype posts?",
        options: [
          "Repeating rocket emojis and price targets",
          "Opening with a clear real-world problem and verified facts from docs",
          "Hiding links and sources",
          "Copy-pasting press releases word for word",
        ],
        correctIndex: 1,
        explanation:
          "High-signal content leads with a relatable problem, verifies technical facts against official docs, and stays genuinely useful.",
      },
      {
        id: "kol-q2",
        prompt: "Where can you inspect exact rubric weights before submitting to a SphereX bounty?",
        options: [
          "Inside the listing's detail page (/earn/[id]) under Details & Judging Criteria",
          "Only after the deadline closes",
          "Nowhere — judging is secret",
          "Inside your browser console",
        ],
        correctIndex: 0,
        explanation:
          "Every opportunity detail page lists tracks, prize breakdowns, skills needed, and judging criteria right up front.",
      },
      {
        id: "kol-q3",
        prompt: "How can non-dev creators receive direct private bounty offers on SphereX?",
        options: [
          "By setting availability on their .teiza Portfolio to accept Hire Me Ju'alah briefs",
          "By transferring their Soulbound badges",
          "Only by deploying Solidity contracts",
          "By turning off IPFS pinning",
        ],
        correctIndex: 0,
        explanation:
          "Sponsors can send private direct Ju'alah proposals to any KOL, designer, or researcher directly from their /u/[handle] profile.",
      },
      {
        id: "kol-q4",
        prompt: "What is the best URL to share with a prospective Web3 sponsor to verify your past work?",
        options: [
          "Your wallet private key",
          "Your public /u/[handle] portfolio and /verify/[certCode] certificate links",
          "A screenshot of a local spreadsheet",
          "An expired Discord invite",
        ],
        correctIndex: 1,
        explanation:
          "Your /u/[handle] profile and /verify/[certCode] URLs show live Soulbound credentials, certificates, endorsements, and proof hashes.",
      },
    ],
  },
];

export function getLearnTrackBySlug(slug: string): LearnTrack | undefined {
  return LEARN_TRACKS.find((t) => t.slug === slug);
}
