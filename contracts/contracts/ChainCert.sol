// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ChainCert {
    struct Certificate {
        address issuer;
        address recipient;
        string courseName;
        string grade;
        string description;
        bytes32 certHash;
        bool revoked;
        uint256 issuedAt;
    }

    Certificate[] public certs;
    mapping(address => uint256[]) private issued;
    mapping(address => uint256[]) private received;
    mapping(bytes32 => uint256) public hashToId;
    mapping(bytes32 => bool) public hashExists;

    function issue(
        address recipient,
        string calldata courseName,
        string calldata grade,
        string calldata description
    ) external returns (uint256) {
        bytes32 h = keccak256(abi.encodePacked(msg.sender, recipient, courseName, block.timestamp));
        require(!hashExists[h], "Duplicate cert");
        uint256 id = certs.length;
        certs.push(Certificate(msg.sender, recipient, courseName, grade, description, h, false, block.timestamp));
        issued[msg.sender].push(id);
        received[recipient].push(id);
        hashToId[h] = id;
        hashExists[h] = true;
        return id;
    }

    function revoke(uint256 id) external {
        require(certs[id].issuer == msg.sender, "Not issuer");
        certs[id].revoked = true;
    }

    function verify(bytes32 certHash) external view returns (bool valid, Certificate memory cert) {
        if (!hashExists[certHash]) return (false, Certificate(address(0), address(0), "", "", "", 0, false, 0));
        cert = certs[hashToId[certHash]];
        valid = !cert.revoked;
    }

    function getCert(uint256 id) external view returns (Certificate memory) { return certs[id]; }
    function getIssued() external view returns (uint256[] memory) { return issued[msg.sender]; }
    function getReceived() external view returns (uint256[] memory) { return received[msg.sender]; }
    function getReceivedFor(address addr) external view returns (uint256[] memory) { return received[addr]; }
    function totalCerts() external view returns (uint256) { return certs.length; }
}
