import { randomBytes } from "@noble/hashes/utils.js";
import { createGroup as MLSCreateGroup, } from "ts-mls";
import { marmotGroupDataToExtension } from "./marmot-group-data.js";
/**
 * Creates a new MLS group with Marmot Group Data Extension.
 *
 * This function orchestrates the creation of an MLS group with the creator as the sole member,
 * including proper Marmot Group Data Extension integration and RFC 9420 compliance.
 *
 * @param params - Parameters for group creation
 * @returns Promise resolving to the created group and related messages
 * @throws Error if group creation fails or parameters are invalid
 */
export async function createGroup(params) {
    const { creatorKeyPackage, marmotGroupData, extensions = [], ciphersuiteImpl, } = params;
    const groupId = marmotGroupData.nostrGroupId;
    // Create Marmot Group Data Extension
    const marmotExtension = marmotGroupDataToExtension(marmotGroupData);
    // Combine all extensions (Marmot extension + any additional extensions)
    const groupExtensions = [marmotExtension, ...extensions];
    // Create the MLS group using ts-mls primitives and capture the ClientState
    const clientState = await MLSCreateGroup(groupId, creatorKeyPackage.publicPackage, creatorKeyPackage.privatePackage, groupExtensions, ciphersuiteImpl);
    return {
        clientState,
    };
}
/**
 * Creates a simple group with minimal configuration for testing.
 *
 * @param creatorKeyPackage - Creator's key package
 * @param ciphersuiteImpl - Cipher suite implementation
 * @param groupName - Optional group name
 * @returns Promise resolving to the created group
 */
export async function createSimpleGroup(creatorKeyPackage, ciphersuiteImpl, groupName = "New Group", options) {
    const marmotGroupData = {
        version: 1,
        nostrGroupId: randomBytes(32),
        name: groupName,
        description: options?.description || "",
        adminPubkeys: options?.adminPubkeys || [],
        relays: options?.relays || [],
        imageHash: null,
        imageKey: null,
        imageNonce: null,
    };
    return createGroup({
        creatorKeyPackage,
        marmotGroupData,
        ciphersuiteImpl,
    });
}
//# sourceMappingURL=group.js.map