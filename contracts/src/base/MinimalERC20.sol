// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

contract MinimalERC20 is IERC20 {
    string public name;
    string public symbol;
    uint8 public immutable decimals;
    uint256 public totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    error InsufficientBalance();
    error InsufficientAllowance();
    error ZeroAddress();

    constructor(string memory _name, string memory _symbol, uint8 _decimals) {
        name = _name;
        symbol = _symbol;
        decimals = _decimals;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        if (spender == address(0)) revert ZeroAddress();
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed != type(uint256).max) {
            if (allowed < amount) revert InsufficientAllowance();
            unchecked {
                allowance[from][msg.sender] = allowed - amount;
            }
        }
        _transfer(from, to, amount);
        return true;
    }

    function _transfer(address from, address to, uint256 amount) internal {
        if (to == address(0)) revert ZeroAddress();
        uint256 bal = balanceOf[from];
        if (bal < amount) revert InsufficientBalance();
        unchecked {
            balanceOf[from] = bal - amount;
            balanceOf[to] += amount;
        }
        emit Transfer(from, to, amount);
    }

    function _mint(address to, uint256 amount) internal {
        if (to == address(0)) revert ZeroAddress();
        totalSupply += amount;
        unchecked {
            balanceOf[to] += amount;
        }
        emit Transfer(address(0), to, amount);
    }
}

/// @notice Devnet mock of MYRC (Shariah-certified Malaysian Ringgit stablecoin).
contract MockMYRC is MinimalERC20 {
    uint256 public constant MAX_FAUCET_AMOUNT = 100_000 ether;

    error FaucetLimitExceeded();

    constructor() MinimalERC20("MYRC (Devnet Mock)", "MYRC", 18) {}

    function faucetMint(address to, uint256 amount) external {
        if (amount > MAX_FAUCET_AMOUNT) revert FaucetLimitExceeded();
        _mint(to, amount);
    }
}

/// @notice Devnet mock of USDC (6 decimals).
contract MockUSDC is MinimalERC20 {
    uint256 public constant MAX_FAUCET_AMOUNT = 100_000 * 1e6;

    error FaucetLimitExceeded();

    constructor() MinimalERC20("USD Coin (Devnet Mock)", "USDC", 6) {}

    function faucetMint(address to, uint256 amount) external {
        if (amount > MAX_FAUCET_AMOUNT) revert FaucetLimitExceeded();
        _mint(to, amount);
    }
}
