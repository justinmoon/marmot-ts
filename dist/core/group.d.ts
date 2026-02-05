import { CiphersuiteImpl, Extension } from "ts-mls";
import { ClientState } from "ts-mls/clientState.js";
import { CompleteKeyPackage } from "./key-package.js";
import { MarmotGroupData } from "./protocol.js";
/**
 * Parameters for creating a new MLS group.
 */
export interface CreateGroupParams {
    /** Creator's complete key package (public + private) */
    creatorKeyPackage: CompleteKeyPackage;
    /** Marmot Group Data configuration */
    marmotGroupData: MarmotGroupData;
    /** Additional group context extensions (optional) */
    extensions?: Extension[];
    /** Cipher suite implementation for cryptographic operations */
    ciphersuiteImpl: CiphersuiteImpl;
}
/**
 * Result of a successful group creation operation.
 */
export interface CreateGroupResult {
    /** The ClientState for the created group */
    clientState: ClientState;
}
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
export declare function createGroup(params: CreateGroupParams): Promise<CreateGroupResult>;
export type SimpleGroupOptions = {
    description?: string;
    adminPubkeys?: string[];
    relays?: string[];
};
/**
 * Creates a simple group with minimal configuration for testing.
 *
 * @param creatorKeyPackage - Creator's key package
 * @param ciphersuiteImpl - Cipher suite implementation
 * @param groupName - Optional group name
 * @returns Promise resolving to the created group
 */
export declare function createSimpleGroup(creatorKeyPackage: CompleteKeyPackage, ciphersuiteImpl: CiphersuiteImpl, groupName?: string, options?: SimpleGroupOptions): Promise<CreateGroupResult>;
