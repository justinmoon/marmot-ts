import { Extension } from "ts-mls";
/**
 * Validates that a key package supports the required Marmot extensions.
 *
 * @param extensions - The extensions from a key package
 * @returns true if the Marmot Group Data Extension is supported
 */
export declare function supportsMarmotExtensions(extensions: Extension[]): boolean;
/**
 * Modifies an {@link Extension} array to ensure it includes the last_resort extension.
 * This is useful for ensuring that key packages are compliant with MIP-00.
 *
 * @param extensions - The extensions to modify
 * @returns The modified extensions
 */
export declare function ensureLastResortExtension(extensions: Extension[]): Extension[];
/** Replaces an extension in an array of extensions */
export declare function replaceExtension(extensions: Extension[], extension: Extension): Extension[];
