import { Rumor } from "applesauce-common/helpers/gift-wrap";
import { EventSigner } from "applesauce-core";
import { EventEmitter } from "eventemitter3";
import { Capabilities, ClientState, CryptoProvider } from "ts-mls";
import { CiphersuiteId, CiphersuiteName } from "ts-mls/crypto/ciphersuite.js";
import { ClientConfig } from "ts-mls/clientConfig.js";
import { SimpleGroupOptions } from "../core/group.js";
import { GroupStateStore, GroupStateStoreBackend } from "../store/group-state-store.js";
import { KeyPackageStore } from "../store/key-package-store.js";
import { BaseGroupHistory, GroupHistoryFactory, MarmotGroup } from "./group/marmot-group.js";
import { NostrNetworkInterface } from "./nostr-interface.js";
export type MarmotClientOptions<THistory extends BaseGroupHistory | undefined = undefined> = {
    /** The signer used for the clients identity */
    signer: EventSigner;
    /** The capabilities to use for the client */
    capabilities?: Capabilities;
    /** The backend to store and load the groups from */
    groupStateBackend: GroupStateStoreBackend;
    /** The backend to store and load the key packages from */
    keyPackageStore: KeyPackageStore;
    /** The crypto provider to use for cryptographic operations */
    cryptoProvider?: CryptoProvider;
    /** The nostr relay pool to use for the client. Should implement GroupNostrInterface for group operations. */
    network: NostrNetworkInterface;
    /** The ClientConfig to use for state hydration (contains auth service and policy) */
    clientConfig?: ClientConfig;
} & (THistory extends undefined ? {} : {
    /** The group history interface to be passed to group instaces */
    historyFactory: GroupHistoryFactory<THistory>;
});
/** Given a MarmotClient type, returns the MarmotGroup class type with the same THistory. */
export type InferGroupType<TClient extends MarmotClient<any>> = TClient extends MarmotClient<infer THistory> ? MarmotGroup<THistory> : never;
type MarmotClientEvents<THistory extends BaseGroupHistory | undefined = any> = {
    /** Emitted when the groups array is updated */
    groupsUpdated: (groups: MarmotGroup<THistory>[]) => any;
    /** Emitted when a group is loaded from the store */
    groupLoaded: (group: MarmotGroup<THistory>) => any;
    /** Emitted when a new group is created */
    groupCreated: (group: MarmotGroup<THistory>) => any;
    /** Emitted when a group is imported from a ClientState object */
    groupImported: (group: MarmotGroup<THistory>) => any;
    /** Emitted when a group is joined */
    groupJoined: (group: MarmotGroup<THistory>) => any;
    /** Emitted when a group is unloaded */
    groupUnloaded: (groupId: Uint8Array) => any;
    /** Emitted when a group is destroyed */
    groupDestroyed: (groupId: Uint8Array) => any;
};
export declare class MarmotClient<THistory extends BaseGroupHistory | undefined = any> extends EventEmitter<MarmotClientEvents<THistory>> {
    #private;
    /** The signer used for the clients identity */
    readonly signer: EventSigner;
    /** The capabilities to use for the client */
    readonly capabilities: Capabilities;
    /** The store for group state (bytes-only) */
    readonly groupStateStore: GroupStateStore;
    /** The backend to store and load the key packages from */
    readonly keyPackageStore: KeyPackageStore;
    /** The nostr relay pool to use for the client */
    readonly network: NostrNetworkInterface;
    /** The ClientConfig used for state hydration */
    readonly clientConfig: ClientConfig;
    /** Crypto provider for cryptographic operations */
    cryptoProvider: CryptoProvider;
    /** An array of all loaded groups */
    get groups(): MarmotGroup<THistory>[];
    /** Group history interface to be passed to group instaces */
    private historyFactory;
    constructor(options: MarmotClientOptions<THistory>);
    /** Get a ciphersuite implementation from a name or id */
    private getCiphersuiteImpl;
    /** Hydrates a SerializedClientState into a ClientState using this client's config */
    private hydrateState;
    /** Serializes a ClientState into bytes */
    private serializeState;
    /** Sets a group instance in the cache */
    private setGroupInstance;
    private clearGroupInstance;
    /** Loads a new group from the store */
    private loadGroup;
    /** Gets a group from cache or loads it from store */
    getGroup(groupId: Uint8Array | string): Promise<MarmotGroup<THistory>>;
    /** Loads all groups from the store and returns them */
    loadAllGroups(): Promise<MarmotGroup<THistory>[]>;
    /** Imports a new group from a ClientState object */
    importGroupFromClientState(state: ClientState): Promise<MarmotGroup<THistory>>;
    /** Unloads a group from the client but does not remove it from the store */
    unloadGroup(groupId: Uint8Array | string): Promise<void>;
    /** Destroys a group and purges the group history */
    destroyGroup(groupId: Uint8Array | string): Promise<void>;
    /** Creates a new simple group */
    createGroup(name: string, options?: SimpleGroupOptions & {
        ciphersuite?: CiphersuiteName | CiphersuiteId;
    }): Promise<MarmotGroup<THistory>>;
    /**
     * Joins a group from a Welcome message received via NIP-59 gift wrap.
     *
     * This method:
     * 1. Decodes the Welcome message from the kind 444 event
     * 2. Finds the matching local KeyPackage private material from the store
     * 3. Calls ts-mls joinGroup() to create a new ClientState
     * 4. Persists the resulting ClientState
     * 5. Returns a MarmotGroup instance ready to ingest group events
     *
     * @param options - Options for joining from a Welcome message
     * @param options.welcomeRumor - The unwrapped kind 444 rumor event containing the Welcome message
     * @param options.keyPackageEventId - Optional ID of the KeyPackage event used for the add (for finding the right key package)
     * @returns Promise resolving to a MarmotGroup instance
     * @throws Error if no matching KeyPackage is found or if joining fails
     */
    joinGroupFromWelcome(options: {
        welcomeRumor: Rumor;
        keyPackageEventId?: string;
    }): Promise<MarmotGroup<THistory>>;
    /**
     * Watches for changes to the groups in the store.
     * Returns an async generator that yields the current list of groups
     * whenever the store changes.
     *
     * @example
     * ```ts
     * for await (const groups of client.watchGroups()) {
     *   console.log(`Groups updated: ${groups.length} groups`);
     * }
     * ```
     */
    watchGroups(): AsyncGenerator<MarmotGroup<THistory>[]>;
    /**
     * Watches for key package changes.
     * Returns an async generator that yields the current list of key packages
     * whenever the store changes.
     *
     * @example
     * ```ts
     * for await (const keyPackages of client.watchKeyPackages()) {
     *   console.log(`Key packages updated: ${keyPackages.length} packages`);
     * }
     * ```
     */
    watchKeyPackages(): AsyncGenerator<Awaited<ReturnType<KeyPackageStore["list"]>>>;
}
export {};
