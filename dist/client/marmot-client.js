import { bytesToHex } from "@noble/hashes/utils.js";
import { hexToBytes } from "applesauce-core/helpers";
import { EventEmitter } from "eventemitter3";
import { defaultCryptoProvider, getCiphersuiteFromName, getCiphersuiteImpl, joinGroup, makePskIndex, } from "ts-mls";
import { getCiphersuiteFromId, } from "ts-mls/crypto/ciphersuite.js";
import { createCredential } from "../core/credential.js";
import { defaultCapabilities } from "../core/default-capabilities.js";
import { createSimpleGroup } from "../core/group.js";
import { generateKeyPackage } from "../core/key-package.js";
import { getWelcome } from "../core/welcome.js";
import { deserializeClientState, serializeClientState, } from "../core/client-state.js";
import { defaultMarmotClientConfig } from "../core/client-state.js";
import { GroupStateStore, } from "../store/group-state-store.js";
import { MarmotGroup, } from "./group/marmot-group.js";
export class MarmotClient extends EventEmitter {
    /** The signer used for the clients identity */
    signer;
    /** The capabilities to use for the client */
    capabilities;
    /** The store for group state (bytes-only) */
    groupStateStore;
    /** The backend to store and load the key packages from */
    keyPackageStore;
    /** The nostr relay pool to use for the client */
    network;
    /** The ClientConfig used for state hydration */
    clientConfig;
    /** Crypto provider for cryptographic operations */
    cryptoProvider;
    /** An array of all loaded groups */
    get groups() {
        return Array.from(this.#groups.values());
    }
    /** Group history interface to be passed to group instaces */
    historyFactory;
    constructor(options) {
        super();
        this.signer = options.signer;
        this.capabilities = options.capabilities ?? defaultCapabilities();
        this.groupStateStore = new GroupStateStore(options.groupStateBackend);
        this.keyPackageStore = options.keyPackageStore;
        this.network = options.network;
        this.cryptoProvider = options.cryptoProvider ?? defaultCryptoProvider;
        this.clientConfig = options.clientConfig ?? defaultMarmotClientConfig;
        // Set the history factory if its set in the options
        this.historyFactory = ("historyFactory" in options ? options.historyFactory : undefined);
    }
    /** Get a ciphersuite implementation from a name or id */
    async getCiphersuiteImpl(name = 1) {
        const suite = typeof name === "string"
            ? getCiphersuiteFromName(name)
            : getCiphersuiteFromId(name);
        // Get a new ciphersuite implementation
        return await getCiphersuiteImpl(suite, this.cryptoProvider);
    }
    /** Hydrates a SerializedClientState into a ClientState using this client's config */
    hydrateState(serialized) {
        return deserializeClientState(serialized, this.clientConfig);
    }
    /** Serializes a ClientState into bytes */
    serializeState(state) {
        return serializeClientState(state);
    }
    /** Internal store for loaded group classes */
    #groups = new Map();
    /** Tracks in-flight group loads to prevent duplicate instances under concurrency */
    #groupLoadPromises = new Map();
    /** Sets a group instance in the cache */
    setGroupInstance(group) {
        this.#groups.set(bytesToHex(group.id), group);
        this.emit("groupsUpdated", this.groups);
    }
    clearGroupInstance(groupId) {
        const id = typeof groupId === "string" ? groupId : bytesToHex(groupId);
        if (this.#groups.has(id)) {
            this.#groups.delete(id);
            this.emit("groupsUpdated", this.groups);
        }
    }
    /** Loads a new group from the store */
    async loadGroup(groupId) {
        const id = typeof groupId === "string" ? hexToBytes(groupId) : groupId;
        const stateBytes = await this.groupStateStore.get(id);
        if (!stateBytes) {
            throw new Error(`Group ${bytesToHex(id)} not found`);
        }
        const state = this.hydrateState(stateBytes);
        return await MarmotGroup.fromClientState(state, {
            stateStore: this.groupStateStore,
            signer: this.signer,
            cryptoProvider: this.cryptoProvider,
            network: this.network,
            history: this.historyFactory,
        });
    }
    /** Gets a group from cache or loads it from store */
    async getGroup(groupId) {
        const id = typeof groupId === "string" ? groupId : bytesToHex(groupId);
        let group = this.#groups.get(id);
        if (!group) {
            const existingLoad = this.#groupLoadPromises.get(id);
            if (existingLoad) {
                group = await existingLoad;
            }
            else {
                const loadPromise = this.loadGroup(groupId)
                    .then((loaded) => {
                    // Save group to cache
                    this.setGroupInstance(loaded);
                    this.emit("groupLoaded", loaded);
                    return loaded;
                })
                    .finally(() => {
                    this.#groupLoadPromises.delete(id);
                });
                this.#groupLoadPromises.set(id, loadPromise);
                group = await loadPromise;
            }
        }
        return group;
    }
    /** Loads all groups from the store and returns them */
    async loadAllGroups() {
        const groupIds = await this.groupStateStore.list();
        return await Promise.all(groupIds.map((groupId) => this.getGroup(groupId)));
    }
    /** Imports a new group from a ClientState object */
    async importGroupFromClientState(state) {
        const id = bytesToHex(state.groupContext.groupId);
        if (await this.groupStateStore.has(state.groupContext.groupId)) {
            throw new Error(`Group ${id} already exists`);
        }
        // Serialize and store the state
        const stateBytes = this.serializeState(state);
        await this.groupStateStore.set(state.groupContext.groupId, stateBytes);
        // Create a new MarmotGroup instance from the ClientState
        const group = await MarmotGroup.fromClientState(state, {
            stateStore: this.groupStateStore,
            signer: this.signer,
            cryptoProvider: this.cryptoProvider,
            network: this.network,
            history: this.historyFactory,
        });
        // Add group to cache
        this.setGroupInstance(group);
        this.emit("groupImported", group);
        return group;
    }
    /** Unloads a group from the client but does not remove it from the store */
    async unloadGroup(groupId) {
        const hex = typeof groupId === "string" ? hexToBytes(groupId) : groupId;
        this.clearGroupInstance(hex);
        this.emit("groupUnloaded", hex);
    }
    /** Destroys a group and purges the group history */
    async destroyGroup(groupId) {
        const id = typeof groupId === "string" ? groupId : bytesToHex(groupId);
        // Get the existing instance or load a new one
        const group = this.#groups.get(id) || (await this.loadGroup(groupId));
        // Use the instance to destroy the group.
        // NOTE: MarmotGroup.destroy() is the single owner of removing group state from storage.
        await group.destroy();
        const hexId = typeof groupId === "string" ? hexToBytes(groupId) : groupId;
        // Remove the group from the cache
        this.#groups.delete(id);
        // Emit events
        this.emit("groupDestroyed", hexId);
        this.emit("groupsUpdated", this.groups);
    }
    /** Creates a new simple group */
    async createGroup(name, options) {
        const ciphersuiteImpl = await this.getCiphersuiteImpl(options?.ciphersuite);
        // generate a new key package
        const pubkey = await this.signer.getPublicKey();
        const credential = await createCredential(pubkey);
        const keyPackage = await generateKeyPackage({
            credential,
            ciphersuiteImpl,
        });
        const { clientState } = await createSimpleGroup(keyPackage, ciphersuiteImpl, name, 
        // Always include the creator as an admin
        { ...options, adminPubkeys: [pubkey, ...(options?.adminPubkeys || [])] });
        // Save the group to the store
        const stateBytes = this.serializeState(clientState);
        await this.groupStateStore.set(clientState.groupContext.groupId, stateBytes);
        // Create and cache the MarmotGroup instance
        const group = new MarmotGroup(clientState, {
            ciphersuite: ciphersuiteImpl,
            stateStore: this.groupStateStore,
            signer: this.signer,
            network: this.network,
            history: this.historyFactory,
        });
        // Save the group to the cache
        this.setGroupInstance(group);
        this.emit("groupCreated", group);
        return group;
    }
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
    async joinGroupFromWelcome(options) {
        const { welcomeRumor, keyPackageEventId: explicitKeyPackageEventId } = options;
        // Decode the Welcome message from the kind 444 event
        const welcome = getWelcome(welcomeRumor);
        // Extract keyPackageEventId from welcome rumor tags if not explicitly provided
        // The keyPackageEventId is stored as an "e" tag in the welcome message per MIP-00
        const keyPackageEventId = explicitKeyPackageEventId ??
            welcomeRumor.tags.find((tag) => tag[0] === "e")?.[1];
        // Get the ciphersuite implementation for the Welcome
        const ciphersuiteImpl = await this.getCiphersuiteImpl(welcome.cipherSuite);
        // Find all local KeyPackage candidates with matching cipherSuite
        const allKeyPackages = await this.keyPackageStore.list();
        const candidatePackages = [];
        // Collect all key packages with matching cipher suite and compute their KeyPackageRef
        // KeyPackageRef is used to identify which encrypted secret in the welcome is ours (RFC 9420)
        for (const keyPackage of allKeyPackages) {
            if (keyPackage.publicPackage.cipherSuite !== welcome.cipherSuite) {
                continue;
            }
            const privatekeyPackage = await this.keyPackageStore.getPrivateKey(keyPackage.keyPackageRef);
            if (!privatekeyPackage)
                continue;
            // Check if this key package's ref matches any secret in the welcome
            // This is the RFC 9420 KeyPackageRef matching semantics
            const hasMatchingSecret = welcome.secrets.some((secret) => secret.newMember.length === keyPackage.keyPackageRef.length &&
                secret.newMember.every((val, idx) => val === keyPackage.keyPackageRef[idx]));
            candidatePackages.push({
                publicPackage: keyPackage.publicPackage,
                privatePackage: privatekeyPackage,
                keyPackageRef: keyPackage.keyPackageRef,
                hasMatchingSecret,
            });
        }
        if (candidatePackages.length === 0) {
            throw new Error("No matching KeyPackage found in local store. Make sure you have published a KeyPackage event.");
        }
        // Log the keyPackageEventId for debugging if available
        if (keyPackageEventId) {
            console.log(`Welcome message references key package event: ${keyPackageEventId}`);
        }
        // Prioritize packages that have matching secrets in the welcome
        // This ensures we try the most likely candidates first (RFC 9420 compliance)
        const prioritizedKeyPackages = [
            ...candidatePackages.filter((p) => p.hasMatchingSecret),
            ...candidatePackages.filter((p) => !p.hasMatchingSecret),
        ];
        // Create an empty PSK index (no pre-shared keys for now)
        const pskIndex = makePskIndex(undefined, {});
        // Try each key package in priority order until one successfully decrypts the Welcome message
        let clientState = null;
        let lastError = null;
        for (const keyPackage of prioritizedKeyPackages) {
            try {
                // Attempt to join the group with this key package
                // The joinGroup function internally uses KeyPackageRef to find the correct secret
                clientState = await joinGroup(welcome, keyPackage.publicPackage, keyPackage.privatePackage, pskIndex, ciphersuiteImpl);
                // If successful, break out of the loop
                break;
            }
            catch (error) {
                // Store the error and continue to the next candidate
                lastError = error instanceof Error ? error : new Error(String(error));
                // Continue trying with the next key package
            }
        }
        if (!clientState) {
            // All key packages failed, throw the last error encountered
            const errorMessage = lastError
                ? `Failed to join group with any matching key package. Last error: ${lastError.message}`
                : "Failed to join group with any matching key package";
            throw new Error(errorMessage);
        }
        // Save the group state to the store
        const stateBytes = this.serializeState(clientState);
        await this.groupStateStore.set(clientState.groupContext.groupId, stateBytes);
        // Create and cache the MarmotGroup instance
        const group = new MarmotGroup(clientState, {
            ciphersuite: ciphersuiteImpl,
            stateStore: this.groupStateStore,
            signer: this.signer,
            network: this.network,
            history: this.historyFactory,
        });
        // Add the group to the cache
        this.setGroupInstance(group);
        this.emit("groupJoined", group);
        return group;
    }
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
    async *watchGroups() {
        // Set up event listeners
        let resolveNext = null;
        const handleChange = () => {
            if (resolveNext) {
                resolveNext();
                resolveNext = null;
            }
        };
        this.groupStateStore.on("groupStateAdded", handleChange);
        this.groupStateStore.on("groupStateUpdated", handleChange);
        this.groupStateStore.on("groupStateRemoved", handleChange);
        try {
            // Yield initial state after listeners are installed to avoid missing updates
            // that occur between snapshot and subscription.
            yield await this.loadAllGroups();
            while (true) {
                // Wait for next change
                await new Promise((resolve) => {
                    resolveNext = resolve;
                });
                // Yield updated groups
                yield await this.loadAllGroups();
            }
        }
        finally {
            // Cleanup
            this.groupStateStore.off("groupStateAdded", handleChange);
            this.groupStateStore.off("groupStateUpdated", handleChange);
            this.groupStateStore.off("groupStateRemoved", handleChange);
        }
    }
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
    async *watchKeyPackages() {
        // Set up event listeners
        let resolveNext = null;
        const handleChange = () => {
            if (resolveNext) {
                resolveNext();
                resolveNext = null;
            }
        };
        this.keyPackageStore.on("keyPackageAdded", handleChange);
        this.keyPackageStore.on("keyPackageRemoved", handleChange);
        try {
            // Yield initial state after listeners are installed to avoid missing updates
            // that occur between snapshot and subscription.
            yield await this.keyPackageStore.list();
            while (true) {
                // Wait for next change
                await new Promise((resolve) => {
                    resolveNext = resolve;
                });
                // Yield updated key packages
                yield await this.keyPackageStore.list();
            }
        }
        finally {
            // Cleanup
            this.keyPackageStore.off("keyPackageAdded", handleChange);
            this.keyPackageStore.off("keyPackageRemoved", handleChange);
        }
    }
}
//# sourceMappingURL=marmot-client.js.map