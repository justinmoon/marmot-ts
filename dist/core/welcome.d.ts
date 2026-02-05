import { Rumor } from "applesauce-common/helpers/gift-wrap";
import { NostrEvent } from "applesauce-core/helpers/event";
import { type Welcome } from "ts-mls/welcome.js";
/**
 * Creates a welcome rumor (kind 444) for a welcome message.
 *
 * @param welcomeMessage - The MLS welcome message
 * @param keyPackageEventId - The ID of the key package event used for the add operation
 * @param author - The author's public key (hex string)
 * @param groupRelays - Array of relay URLs for the group
 * @returns Welcome rumor with precomputed ID
 */
export declare function createWelcomeRumor({ welcome, author, groupRelays, keyPackageEventId, }: {
    welcome: Welcome;
    author: string;
    keyPackageEventId?: string;
    groupRelays: string[];
}): Rumor;
/**
 * Gets the Welcome message from a kind 444 event.
 *
 * @param event - The Nostr event containing the welcome message
 * @returns The decoded Welcome message
 * @throws Error if the content cannot be decoded
 */
export declare function getWelcome(event: NostrEvent | Rumor): Welcome;
