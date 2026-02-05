import { Extension } from "ts-mls";
import { MarmotGroupData } from "./protocol.js";
/**
 * Marmot Group Data Extension Implementation (MIP-01)
 *
 * This module implements the mandatory Marmot Group Data Extension which links
 * MLS groups to Nostr metadata and provides cryptographically secure group state.
 *
 * Extension Identifier: 0xF2EE
 *
 * Note: Image encryption/decryption functions will be added in MIP-04 implementation.
 *
 * @see https://github.com/marmot-protocol/marmot/blob/master/01.md#marmot-group-data-extension
 */
/**
 * Encodes a Marmot Group Data Extension according to TLS presentation language.
 *
 * @param data - The group data to encode
 * @returns TLS-encoded extension data
 * @throws Error if validation fails
 */
export declare function encodeMarmotGroupData(data: MarmotGroupData): Uint8Array;
/**
 * Decodes a Marmot Group Data Extension from TLS-encoded bytes.
 *
 * @param extensionData - The TLS-encoded extension data
 * @returns Decoded group data
 * @throws Error if the data is malformed or invalid
 */
export declare function decodeMarmotGroupData(extensionData: Uint8Array): MarmotGroupData;
/**
 * Creates a new Marmot Group Data Extension with the provided parameters.
 *
 * @param params - Partial MarmotGroupData with optional fields
 * @returns Encoded extension data ready for use in MLS
 */
export declare function createMarmotGroupData(params?: Partial<MarmotGroupData>): Uint8Array;
/**
 * Validates that an admin public key is authorized in the group data.
 *
 * @param groupData - The decoded group data
 * @param adminPubkey - The public key to check (hex-encoded)
 * @returns true if the admin is authorized
 */
export declare function isAdmin(groupData: MarmotGroupData, adminPubkey: string): boolean;
/**
 * Converts MarmotGroupData to an Extension object for use in MLS groups.
 *
 * @param data - The Marmot group data to convert
 * @returns Extension object with Marmot Group Data Extension type and encoded data
 */
export declare function marmotGroupDataToExtension(data: MarmotGroupData): Extension;
