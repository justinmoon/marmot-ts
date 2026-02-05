import { defaultCryptoProvider } from "ts-mls";
import { getCiphersuiteFromName, } from "ts-mls/crypto/ciphersuite.js";
import { generateKeyPackage as MLSGenerateKeyPackage, makeKeyPackageRef, } from "ts-mls/keyPackage.js";
import { createThreeMonthLifetime } from "../utils/timestamp.js";
import { ensureMarmotCapabilities } from "./capabilities.js";
import { getCredentialPubkey } from "./credential.js";
import { defaultCapabilities } from "./default-capabilities.js";
import { ensureLastResortExtension } from "./extensions.js";
/** Create default extensions for a key package */
export function keyPackageDefaultExtensions() {
    return ensureLastResortExtension([]);
}
/** Calculates a key package reference with the hash implementation based on the key package's cipher suite */
export async function calculateKeyPackageRef(keyPackage, cryptoProvider) {
    const ciphersuite = getCiphersuiteFromName(keyPackage.cipherSuite);
    const ciphersuiteImpl = await (cryptoProvider ?? defaultCryptoProvider).getCiphersuiteImpl(ciphersuite);
    return await makeKeyPackageRef(keyPackage, ciphersuiteImpl.hash);
}
/** Generate a marmot key package that is compliant with MIP-00 */
export async function generateKeyPackage({ credential, capabilities, lifetime, extensions, ciphersuiteImpl, }) {
    if (credential.credentialType !== "basic")
        throw new Error("Marmot key packages must use a basic credential");
    // Ensure the credential has a valid pubkey
    getCredentialPubkey(credential);
    return await MLSGenerateKeyPackage(credential, capabilities
        ? ensureMarmotCapabilities(capabilities)
        : defaultCapabilities(), lifetime ?? createThreeMonthLifetime(), extensions
        ? ensureLastResortExtension(extensions)
        : keyPackageDefaultExtensions(), ciphersuiteImpl);
}
//# sourceMappingURL=key-package.js.map