import { Rumor } from "applesauce-common/helpers/gift-wrap";
import { NostrEvent } from "nostr-tools";
import { ClientState } from "ts-mls/clientState.js";
import { CiphersuiteImpl } from "ts-mls/crypto/ciphersuite.js";
import { type MLSMessage } from "ts-mls/message.js";
/**
 * Reads a {@link NostrEvent} and returns the {@link MLSMessage} it contains.
 * Decrypts the NIP-44 encrypted content using the exporter_secret from the group state.
 *
 * @param message - The Nostr event containing the encrypted MLS message
 * @param clientState - The ClientState for the group (to get exporter_secret)
 * @param ciphersuite - The ciphersuite implementation
 * @returns The decoded MLSMessage
 */
export declare function decryptGroupMessageEvent(message: NostrEvent, clientState: ClientState, ciphersuite: CiphersuiteImpl): Promise<MLSMessage>;
/**
 * Encrypts the content of a group event using NIP-44.
 *
 * @param state - The ClientState for the group (to get exporter_secret)
 * @param ciphersuite - The ciphersuite implementation
 * @param message - The MLS message to encrypt
 * @returns The encrypted content
 */
export declare function createEncryptedGroupEventContent({ state, ciphersuite, message, }: {
    state: ClientState;
    ciphersuite: CiphersuiteImpl;
    message: MLSMessage;
}): Promise<string>;
/**
 * Creates a signed Nostr event (kind 445) for a group message (commit, proposal, or application).
 * Encrypts the MLSMessage using NIP-44 with keys derived from the group's exporter_secret.
 *
 * According to MIP-03:
 * 1. Get exporter_secret from current group epoch
 * 2. Generate keypair using exporter_secret as private key
 * 3. Encrypt MLSMessage with NIP-44 using that keypair
 * 4. Publish using a separate ephemeral keypair (for privacy)
 *
 * @param message - The MLS message to encrypt and send
 * @param state - The ClientState for the group (to get exporter_secret and group ID)
 * @param ciphersuite - The ciphersuite implementation
 * @returns Signed Nostr event ready to publish
 */
export declare function createGroupEvent({ message, state, ciphersuite, }: {
    message: MLSMessage;
    state: ClientState;
    ciphersuite: CiphersuiteImpl;
}): Promise<NostrEvent>;
/** A type for a decrypted group message event */
export type GroupMessagePair = {
    event: NostrEvent;
    message: MLSMessage;
};
/**
 * Serializes a Nostr event (rumor) to application data for use in MLS application messages.
 *
 * According to the Marmot spec (MIP-03), application messages contain unsigned Nostr events
 * (rumors) as their payload. This function:
 * 1. Ensures the event is unsigned (removes sig field if present)
 * 2. Serializes the event to JSON
 * 3. Converts the JSON string to UTF-8 bytes
 *
 * The inner Nostr events MUST:
 * - Be unsigned (no sig field) to prevent leaks from being publishable
 * - Use the member's Nostr identity key for the pubkey field
 * - NOT include "h" tags or other tags that would identify the group
 *
 * @param rumor - The unsigned Nostr event (rumor) to serialize
 * @returns The serialized event as Uint8Array (UTF-8 encoded JSON)
 */
export declare function serializeApplicationRumor(rumor: Rumor): Uint8Array;
/** Deserializes an application message into a MIP-03 rumor */
export declare function deserializeApplicationRumor(data: Uint8Array): Rumor;
/**
 * Sorts group commits according to MIP-03.
 *
 * When multiple admins send commits for the same epoch, we need to apply exactly one. The priority order is:
 * 1. Epoch number (process commits in epoch order)
 * 2. created_at timestamp (earliest wins)
 * 3. event id (lexicographically smallest wins as tiebreaker)
 *
 * @param commits - The commits to sort
 * @returns The sorted commits
 */
export declare function sortGroupCommits(commits: GroupMessagePair[]): GroupMessagePair[];
/** Read an array of group message events into MLSMessages and an array of unreadable events */
export declare function readGroupMessages(events: NostrEvent[], state: ClientState, ciphersuite: CiphersuiteImpl): Promise<{
    read: GroupMessagePair[];
    unreadable: NostrEvent[];
}>;
