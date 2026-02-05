import { bytesToHex } from "@noble/hashes/utils.js";
import { defaultCryptoProvider } from "ts-mls";
import { calculateKeyPackageRef } from "../core/key-package.js";
import { EventEmitter } from "eventemitter3";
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
export class KeyPackageStore extends EventEmitter {
    backend;
    cryptoProvider;
    /**
     * Creates a new KeyPackageStore instance.
     * @param backend - The storage backend to use (e.g., localForage)
     * @param options - Options for the store
     */
    constructor(backend, { cryptoProvider } = {}) {
        super();
        this.backend = backend;
        this.cryptoProvider = cryptoProvider ?? defaultCryptoProvider;
    }
    /**
     * Resolves the storage key from various input types.
     * @param hashOrPackage - The hash or key package to resolve
     */
    async resolveStorageKey(hashOrPackage) {
        if (typeof hashOrPackage === "string") {
            // Already a hex string
            return hashOrPackage;
        }
        if (hashOrPackage instanceof Uint8Array) {
            // Convert Uint8Array to hex
            return bytesToHex(hashOrPackage);
        }
        // Calculate the key package reference from the public package
        return bytesToHex(await calculateKeyPackageRef(hashOrPackage, this.cryptoProvider));
    }
    /** Ensures that a stored key package object has a key package reference */
    async ensureKeyPackageRef(keyPackage) {
        // Skip calculation if the key package reference is already present
        if ("keyPackageRef" in keyPackage &&
            keyPackage.keyPackageRef instanceof Uint8Array)
            return keyPackage;
        return {
            ...keyPackage,
            keyPackageRef: await calculateKeyPackageRef(keyPackage.publicPackage, this.cryptoProvider),
        };
    }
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
    async add(keyPackage) {
        const key = await this.resolveStorageKey(keyPackage.publicPackage);
        // Serialize the key package for storage
        const serialized = {
            keyPackageRef: await calculateKeyPackageRef(keyPackage.publicPackage, this.cryptoProvider),
            publicPackage: keyPackage.publicPackage,
            privatePackage: keyPackage.privatePackage,
        };
        await this.backend.setItem(key, serialized);
        const stored = await this.ensureKeyPackageRef(serialized);
        this.emit("keyPackageAdded", stored);
        return key;
    }
    /**
     * Retrieves only the public key package from the store.
     *
     * This method is useful when you only need the public component and want to avoid
     * loading the private key into memory.
     *
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     * @returns A promise that resolves to the public key package, or null if not found
     */
    async getPublicKey(ref) {
        const key = await this.resolveStorageKey(ref);
        const stored = await this.backend.getItem(key);
        return stored ? stored.publicPackage : null;
    }
    /**
     * Retrieves only the private key package from the store.
     *
     * Use this method when you need access to the private keys for cryptographic operations.
     * Be cautious about keeping private keys in memory longer than necessary.
     *
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     */
    async getPrivateKey(ref) {
        const key = await this.resolveStorageKey(ref);
        const stored = await this.backend.getItem(key);
        return stored ? stored.privatePackage : null;
    }
    /**
     * Retrieves the complete key package (both public and private) from the store.
     *
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     * @returns A promise that resolves to the complete key package, or null if not found
     */
    async getKeyPackage(ref) {
        const key = await this.resolveStorageKey(ref);
        const stored = await this.backend.getItem(key);
        return stored && (await this.ensureKeyPackageRef(stored));
    }
    /**
     * Removes a key package from the store.
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     */
    async remove(ref) {
        const key = await this.resolveStorageKey(ref);
        const stored = await this.backend.getItem(key);
        await this.backend.removeItem(key);
        if (stored) {
            const withRef = await this.ensureKeyPackageRef(stored);
            this.emit("keyPackageRemoved", withRef.keyPackageRef);
        }
    }
    /**
     * Lists all public key packages stored in the store.
     * @returns An array of public key packages
     */
    async list() {
        const allKeys = await this.backend.keys();
        const packages = await Promise.all(allKeys.map((key) => this.backend
            .getItem(key)
            .then((pkg) => pkg && this.ensureKeyPackageRef(pkg))));
        // Filter out null values and validate that items are CompleteKeyPackages
        return packages
            .filter((pkg) => pkg !== null)
            .map((pkg) => ({
            // NOTE: Explicicly omit the private key package here since in most cases clients will not need it for listing stored key packages
            keyPackageRef: pkg.keyPackageRef,
            publicPackage: pkg.publicPackage,
        }));
    }
    /** Gets the count of key packages stored. */
    async count() {
        const packages = await this.list();
        return packages.length;
    }
    /** Clears all key packages from the store. */
    async clear() {
        const allKeys = await this.backend.keys();
        for (const key of allKeys) {
            const stored = await this.backend.getItem(key);
            await this.backend.removeItem(key);
            if (stored) {
                const withRef = await this.ensureKeyPackageRef(stored);
                this.emit("keyPackageRemoved", withRef.keyPackageRef);
            }
        }
    }
    /**
     * Checks if a key package exists in the store.
     * @param ref - The key package reference (as Uint8Array or hex string) or the public key package
     */
    async has(ref) {
        const key = await this.resolveStorageKey(ref);
        const item = await this.backend.getItem(key);
        return item !== null;
    }
}
//# sourceMappingURL=key-package-store.js.map