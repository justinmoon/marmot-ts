import { CryptoProvider } from "ts-mls";
import { Capabilities } from "ts-mls/capabilities.js";
import { Credential } from "ts-mls/credential.js";
import { CiphersuiteImpl } from "ts-mls/crypto/ciphersuite.js";
import { Extension } from "ts-mls/extension.js";
import { KeyPackage, PrivateKeyPackage } from "ts-mls/keyPackage.js";
import { Lifetime } from "ts-mls/lifetime.js";
/**
 * A complete key package containing both public and private components.
 *
 * The public package can be shared with others to add this participant to groups,
 * while the private package must be kept secret and is used for decryption and signing.
 */
export type CompleteKeyPackage = {
    /** The public key package that can be shared with others */
    publicPackage: KeyPackage;
    /** The private key package that must be kept secret */
    privatePackage: PrivateKeyPackage;
};
/** Create default extensions for a key package */
export declare function keyPackageDefaultExtensions(): Extension[];
/** Calculates a key package reference with the hash implementation based on the key package's cipher suite */
export declare function calculateKeyPackageRef(keyPackage: KeyPackage, cryptoProvider?: CryptoProvider): Promise<Uint8Array>;
/** Options for generating a marmot key package */
export type GenerateKeyPackageOptions = {
    credential: Credential;
    capabilities?: Capabilities;
    lifetime?: Lifetime;
    extensions?: Extension[];
    ciphersuiteImpl: CiphersuiteImpl;
};
/** Generate a marmot key package that is compliant with MIP-00 */
export declare function generateKeyPackage({ credential, capabilities, lifetime, extensions, ciphersuiteImpl, }: GenerateKeyPackageOptions): Promise<CompleteKeyPackage>;
