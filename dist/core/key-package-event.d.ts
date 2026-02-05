import { NostrEvent, UnsignedEvent } from "applesauce-core/helpers/event";
import { CiphersuiteId } from "ts-mls/crypto/ciphersuite.js";
import { ExtensionType } from "ts-mls/extension.js";
import { KeyPackage } from "ts-mls/keyPackage.js";
import { KeyPackageClient, MLS_VERSIONS } from "./protocol.js";
/** Get the KeyPackage from a kind 443 event */
export declare function getKeyPackage(event: NostrEvent): KeyPackage;
/** Gets the MLS protocol version from a kind 443 event */
export declare function getKeyPackageMLSVersion(event: NostrEvent): MLS_VERSIONS | undefined;
/** Gets the MLS cipher suite from a kind 443 event */
export declare function getKeyPackageCipherSuiteId(event: NostrEvent): CiphersuiteId | undefined;
/** Gets the MLS extensions for a kind 443 event */
export declare function getKeyPackageExtensions(event: NostrEvent): ExtensionType[] | undefined;
/** Gets the relays for a kind 443 event */
export declare function getKeyPackageRelays(event: NostrEvent): string[] | undefined;
/** Gets the client for a kind 443 event */
export declare function getKeyPackageClient(event: NostrEvent): KeyPackageClient | undefined;
export type CreateKeyPackageEventOptions = {
    /** The MLS key package to encode in the event */
    keyPackage: KeyPackage;
    /** The pubkey of the event author (must match the credential in the key package) */
    pubkey: string;
    /** The relays where this key package should be published */
    relays: string[];
    /** Optional client identifier (e.g., "marmot-examples") */
    client?: string;
};
/**
 * Creates an unsigned Nostr event (kind 443) for a MLS key package.
 * The event can be signed and published to allow others to add the user to MLS groups.
 *
 * @param options - Configuration for creating the key package event
 * @returns An unsigned Nostr event ready to be signed and published
 */
export declare function createKeyPackageEvent(options: CreateKeyPackageEventOptions): UnsignedEvent;
export type CreateDeleteKeyPackageEventOptions = {
    /** The pubkey of the event author (must match the author of the key packages being deleted) */
    pubkey: string;
    /** Array of event IDs or full events to delete (must all be kind 443) */
    events: (string | NostrEvent)[];
};
/**
 * Creates an unsigned Nostr event (kind 5) to delete multiple key package events.
 * The event can be signed and published to request deletion of key packages.
 *
 * @param options - Configuration for creating the delete event
 * @returns An unsigned Nostr event ready to be signed and published
 * @throws Error if any of the events are not kind 443
 */
export declare function createDeleteKeyPackageEvent(options: CreateDeleteKeyPackageEventOptions): UnsignedEvent;
