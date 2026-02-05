/** Check if a MLSMessage is a private message */
export function isPrivateMessage(message) {
    return message.wireformat === "mls_private_message";
}
//# sourceMappingURL=message.js.map