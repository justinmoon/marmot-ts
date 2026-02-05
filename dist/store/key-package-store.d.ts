import { CryptoProvider } from "ts-mls";
import { KeyPackage, PrivateKeyPackage } from "ts-mls/keyPackage.js";
import { KeyValueStoreBackend } from "../utils/key-value.js";
import { EventEmitter } from "eventemitter3";
export type StoredKeyPackage = {
    /** The calculated key package reference (should be used to identify the key package) */
    keyPackageRef: Uint8Array;
    /** The public key package */
    publicPackage: KeyPackage;
    /** The private key package */
    privatePackage: PrivateKeyPackage;
};
/** A type for listing the key package without the private package */
export type ListedKeyPackage = Omit<StoredKeyPackage, "privatePackage">;
/** A generic interface for a key-value store */
export interface KeyPackageStoreBackend extends KeyValueStoreBackend<StoredKeyPackage> {
}
/** Options for creating a {@link KeyPackageStore} instance */
export type KeyPackageStoreOptions = {
    /** The crypto provider to use for cryptographic operations */
    cryptoProvider?: CryptoProvider;
};
type KeyPackageStoreEvents = {
    /** Emitted when a key package is added */
    keyPackageAdded: (keyPackage: StoredKeyPackage) => any;
    /** Emitted when a key package is removed */
    keyPackageRemoved: (keyPackageRef: Uint8Array) => any;
};
/**
 * Stores key packages in a {@link KeyPackageStoreBackend}.
 *
 * This class provides a simple interface for managing complete key packages, including their private components.
 * It's designed to work with any backend that implements the {@link KeyPackageStoreBackend} interface.
 *
 * @example
 * ```typescript
 * const store = new KeyPackageStore(backend);
 *
 * // Add a complete key package
 * await store.add({ publicPackage, privatePackage });
 * // List all key packages
 * const packages = await store.list();
 * // Get a specific key package by its publicKey
 * const publicPackage = await store.getPublicKey(publicKey);
 * const privatePackage = await store.getPrivateKey(publicKey);
 * // Remove a key package
 * await store.remove(publicPackage);
 * ```
 */
export declare class KeyPackageStore extends EventEmitter<KeyPackageStoreEvents> {
    private backend;
    private readonly cryptoProvider;
    /**
     * Creates a new KeyPackageStore instance.
     * @param backend - The storage backend to use (e.g., localForage)
     * @param options - Options for the store
     */
    constructor(backend: KeyPackageStoreBackend, { cryptoProvider }?: KeyPackageStoreOptions);
    /**
     * Resolves the storage key from various input types.
     * @param hashOrPackage - The hash or key package to resolve
     */
    private resolveStorageKey;
    /** Ensures that a stored key package object has a key package reference */
    private ensureKeyPackageRef;
    /**
     * Adds a complete key package to the store.
     *
     * @param keyPackage - The complete key package containing both public and private components
     * @returns A promise that resolves to the storage key used
     *
     * @example
     * ```typescript
     * const keyPackage = await marmot.createKeyPackage(credential);
     * const key = await store.add(keyPackage);
     * console.log(`Stored key package with key: ${key}`);
     * ```
     */
    add(keyPackage: Omit<StoredKeyPackage, "keyPackageRef">): Promise<string>;
    /**
     * Retrieves only the public key package from the store.
     *
     * This method is useful when you only need the public component and want to avoid
     * loading the private key into memory.
     *
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     * @returns A promise that resolves to the public key package, or null if not found
     */
    getPublicKey(ref: Uint8Array | string | KeyPackage): Promise<KeyPackage | null>;
    /**
     * Retrieves only the private key package from the store.
     *
     * Use this method when you need access to the private keys for cryptographic operations.
     * Be cautious about keeping private keys in memory longer than necessary.
     *
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     */
    getPrivateKey(ref: Uint8Array | string | KeyPackage): Promise<PrivateKeyPackage | null>;
    /**
     * Retrieves the complete key package (both public and private) from the store.
     *
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     * @returns A promise that resolves to the complete key package, or null if not found
     */
    getKeyPackage(ref: Uint8Array | string | KeyPackage): Promise<StoredKeyPackage | null>;
    /**
     * Removes a key package from the store.
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     */
    remove(ref: Uint8Array | string | KeyPackage): Promise<void>;
    /**
     * Lists all public key packages stored in the store.
     * @returns An array of public key packages
     */
    list(): Promise<ListedKeyPackage[]>;
    /** Gets the count of key packages stored. */
    count(): Promise<number>;
    /** Clears all key packages from the store. */
    clear(): Promise<void>;
    /**
     * Checks if a key package exists in the store.
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     */
    has(ref: Uint8Array | string | KeyPackage): Promise<boolean>;
}
export {};
