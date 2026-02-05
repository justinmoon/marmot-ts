import { ClientConfig } from "ts-mls/clientConfig.js";
import { ClientState } from "ts-mls/clientState.js";
import { MarmotGroupData } from "./protocol.js";
/** Default ClientConfig for Marmot */
export declare const defaultMarmotClientConfig: {
    auth_service: import("ts-mls").AuthenticationService;
    keyRetentionConfig: import("ts-mls").KeyRetentionConfig;
    lifetimeConfig: import("ts-mls").LifetimeConfig;
    keyPackageEqualityConfig: import("ts-mls").KeyPackageEqualityConfig;
    paddingConfig: import("ts-mls").PaddingConfig;
    authService: {
        validateCredential(_credential: import("ts-mls").Credential, _signaturePublicKey: Uint8Array): Promise<boolean>;
    };
};
/**
 * Extracts MarmotGroupData from a ClientState's extensions.
 *
 * @param clientState - The ClientState to extract data from
 * @returns The MarmotGroupData if found, null otherwise
 */
export declare function extractMarmotGroupData(clientState: ClientState): MarmotGroupData | null;
/**
 * Gets the group ID from ClientState as a hex string.
 *
 * @param clientState - The ClientState to get group ID from
 * @returns Hex string representation of the group ID
 */
export declare function getGroupIdHex(clientState: ClientState): string;
/**
 * Gets the Nostr group ID from ClientState as a hex string.
 *
 * @param clientState - The ClientState to get Nostr group ID from
 * @returns Hex string representation of the Nostr group ID
 */
export declare function getNostrGroupIdHex(clientState: ClientState): string;
/**
 * Gets the current epoch from ClientState.
 *
 * @param clientState - The ClientState to get epoch from
 * @returns The current epoch number
 */
export declare function getEpoch(clientState: ClientState): number;
/**
 * Gets the member count from ClientState.
 *
 * @param clientState - The ClientState to get member count from
 * @returns The number of members in the group
 */
export declare function getMemberCount(clientState: ClientState): number;
/**
 * The serialized form of ClientState for storage.
 * Uses binary TLS encoding provided by ts-mls library.
 */
export type SerializedClientState = Uint8Array;
/**
 * Serializes a ClientState object for storage.
 * Uses the ts-mls library's binary encoding (TLS format).
 *
 * @param state - The ClientState to serialize
 * @returns Binary representation of the state
 */
export declare function serializeClientState(state: ClientState): SerializedClientState;
/**
 * Deserializes a stored client state back into a ClientState object.
 * Uses the ts-mls library's binary decoding (TLS format).
 * Re-injects the ClientConfig.
 *
 * @param stored - The stored binary state
 * @param config - The ClientConfig to inject (contains AuthenticationService)
 * @returns The reconstructed ClientState
 */
export declare function deserializeClientState(stored: SerializedClientState, config: ClientConfig): ClientState;
