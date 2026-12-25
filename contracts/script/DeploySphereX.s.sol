// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { MockMYRC, MockUSDC } from "../src/base/MinimalERC20.sol";
import { SphereXIdentity } from "../src/SphereXIdentity.sol";
import { SphereXCredentials } from "../src/SphereXCredentials.sol";
import { SphereXBountyEscrow } from "../src/SphereXBountyEscrow.sol";
import { TestBase } from "../test/TestBase.sol";

contract DeploySphereX is TestBase {
    function run() external {
        uint256 deployerPk = vm.envUint("DEPLOYER_PRIVATE_KEY");
        vm.startBroadcast(deployerPk);

        MockMYRC myrc = new MockMYRC();
        MockUSDC usdc = new MockUSDC();
        SphereXIdentity identity = new SphereXIdentity();
        SphereXCredentials credentials = new SphereXCredentials();
        SphereXBountyEscrow escrow = new SphereXBountyEscrow(address(identity), address(credentials));

        credentials.setAuthorizedMinter(address(escrow), true);
        escrow.setRequireHandleToSubmit(true);
        address deployer = vm.addr(deployerPk);
        identity.setFeeConfig(address(myrc), deployer, 500 ether, 100 ether, 10 ether);
        identity.createVoucher(keccak256("TEIZA-HACK-2026"), 100);

        // Touch deployed addresses to silence unused warnings
        require(address(myrc) != address(0) && address(usdc) != address(0), "Mock deploy failed");

        vm.stopBroadcast();
    }
}
