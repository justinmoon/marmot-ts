import type { Rumor } from "applesauce-common/helpers/gift-wrap";
import type { EventSigner } from "applesauce-core/event-factory";
import { type NostrEvent } from "applesauce-core/helpers/event";
import { EventEmitter } from "eventemitter3";
import { CiphersuiteImpl, ClientState, CryptoProvider, type ProcessMessageResult, Proposal } from "ts-mls";
import { type IncomingMessageCallback } from "ts-mls/incomingMessageAction.js";
import { MarmotGroupData } from "../../core/protocol.js";
import { GroupStateStore } from "../../store/group-state-store.js";
import { NostrNetworkInterface, PublishResponse } from "../nostr-interface.js";
/**
 * The minimum interface for a group to store them MLS messages
 * Implementations should extend this with methods for querying and loading stored messages
 */
export interface BaseGroupHistory {
    /** Saves a new application message to the group history */
    saveMessage(message: Uint8Array): Promise<void>;
    /** Purge the group history, called when group is destroyed */
    purgeMessages(): Promise<void>;
}
/** A factory function that creates a {@link BaseGroupHistory} instance for a group id */
export type GroupHistoryFactory<THistory extends BaseGroupHistory | undefined = undefined> = (groupId: Uint8Array) => THistory;
export type ProposalContext = {
    state: ClientState;
    ciphersuite: CiphersuiteImpl;
    groupData: MarmotGroupData;
};
/** A function that builds an MLS Proposal from group context */
export type ProposalAction<T extends Proposal | Proposal[]> = (context: ProposalContext) => Promise<T>;
/** A method that creates a {@link ProposalAction} from a set of arguments */
export type ProposalBuilder<Args extends unknown[], T extends Proposal | Proposal[]> = (...args: Args) => ProposalAction<T>;
export type MarmotGroupOptions<THistory extends BaseGroupHistory | undefined = undefined> = {
    /** The state store to store and load group state from */
    stateStore: GroupStateStore;
    /** The signer used for the clients identity */
    signer: EventSigner;
    /** The ciphersuite implementation to use for the group */
    ciphersuite: CiphersuiteImpl;
    /** The nostr relay pool to use for the group. Should implement GroupNostrInterface for group operations. */
    network: NostrNetworkInterface;
    /** The storage interface for the groups application message history (optional) */
    history?: THistory | GroupHistoryFactory<THistory>;
};
/** Information about a welcome recipient */
export type WelcomeRecipient = {
    /** The recipient's Nostr public key */
    pubkey: string;
    /** The ID of KeyPackage event (kind 443) used for add operation */
    keyPackageEventId: string;
};
/**
 * Build an incoming-message callback that enforces MIP-03 "admin-only commits".
 *
 * Kept as a pure helper for test ergonomics and clearer policy control.
 */
export declare function createAdminCommitPolicyCallback(args: {
    ratchetTree: ClientState["ratchetTree"];
    adminPubkeys: string[];
    onUnverifiableCommit?: "reject" | "retry";
}): IncomingMessageCallback;
/** Map of events that can be emitted by a MarmotGroup */
type MarmotGroupEvents<THistory extends BaseGroupHistory | undefined = any> = {
    /** Emitted when the group state is updated */
    stateChanged: (state: ClientState) => any;
    /** Emitted when a new application message is received */
    applicationMessage: (message: Uint8Array) => any;
    /** Emitted when the group state is saved */
    stateSaved: (group: MarmotGroup<THistory>) => any;
    /** Emitted when the group is destroyed */
    destroyed: (group: MarmotGroup<THistory>) => any;
    /** Emitted when history persistence fails (best-effort, non-blocking) */
    historyError: (error: Error) => any;
};
/**
 * The main class for interacting with a MLS group
 * @template THistory - The type of the history store to use for the group, must implement the {@link BaseGroupHistory} interface. (Default is no history store)
 */
export declare class MarmotGroup<THistory extends BaseGroupHistory | undefined = undefined> extends EventEmitter<MarmotGroupEvents<THistory>> {
    #private;
    /** The state store to store and load group state from */
    readonly stateStore: GroupStateStore;
    /** The signer used for the clients identity */
    readonly signer: EventSigner;
    /** The ciphersuite implementation to use for the group */
    readonly ciphersuite: CiphersuiteImpl;
    /** The nostr relay pool to use for the group */
    readonly network: NostrNetworkInterface;
    /** The storage interface for the groups application message history */
    readonly history: THistory;
    /** Whether group state has been modified */
    dirty: boolean;
    get id(): Uint8Array<ArrayBufferLike>;
    /** The group id as a hex string */
    idStr: string;
    /** Read the current group state */
    get state(): ClientState;
    get groupData(): MarmotGroupData | null;
    get unappliedProposals(): import("ts-mls").UnappliedProposals;
    /**
     * Overrides the current group state
     * @warning It is not recommended to use this
     */
    set state(newState: ClientState);
    get relays(): string[] | undefined;
    constructor(state: ClientState, options: MarmotGroupOptions<THistory>);
    /** Creates a new {@link MarmotGroup} instance from a {@link ClientState} object */
    static fromClientState<THistory extends BaseGroupHistory | undefined = undefined>(state: ClientState, options: Omit<MarmotGroupOptions<THistory>, "ciphersuite"> & {
        cryptoProvider?: CryptoProvider;
    }): Promise<MarmotGroup<THistory>>;
    /** Persists any pending changes to the group state in the store */
    save(): Promise<void>;
    /** Publish an event to the group relays */
    publish(event: NostrEvent): Promise<Record<string, PublishResponse>>;
    /**
     * Creates and publishes a proposal as a private MLS message.
     * @returns Promise resolving to the publish response from the relays
     */
    propose<Args extends unknown[], T extends Proposal | Proposal[]>(action: ProposalBuilder<Args, T>, ...args: Args): Promise<Record<string, PublishResponse>>;
    propose<Args extends unknown[], T extends Proposal | Proposal[]>(action: ProposalAction<T>): Promise<Record<string, PublishResponse>>;
    /** Sends a proposal to the group relays */
    sendProposal(proposal: Proposal): Promise<Record<string, PublishResponse>>;
    /**
     * Creates and sends an application message to the group.
     *
     * Application messages contain actual content shared within the group (e.g., chat messages,
     * reactions, etc.). The inner Nostr event (rumor) must be unsigned and will be serialized
     * according to the Marmot spec.
     *
     * @param rumor - The unsigned Nostr event (rumor) to send as an application message
     * @returns Promise resolving to the publish response from the relays
     */
    sendApplicationRumor(rumor: Rumor): Promise<Record<string, PublishResponse>>;
    /**
     * Creates a commit from proposals and sends it to the group.
     *
     * You can provide proposals in two ways:
     * 1. Pass extraProposals to include new proposals inline
     * 2. Pass proposalRefs to select specific proposals from unappliedProposals
     * 3. Pass both to combine new proposals with selected ones
     *
     * If no extraProposals or proposalRefs are provided, createCommit will use ALL proposals
     * from state.unappliedProposals automatically.
     *
     * @param options - Options for creating the commit
     * @param options.extraProposals - New proposals to include in the commit (inline)
     * @param options.proposalRefs - Proposal references (hex strings) to select from unappliedProposals
     * @param options.welcomeRecipients - Explicit list of users to send Welcome messages to (for Add operations)
     */
    commit(options?: {
        extraProposals?: (Proposal | ProposalAction<Proposal> | (Proposal | ProposalAction<Proposal>)[])[];
        proposalRefs?: string[];
        welcomeRecipients?: WelcomeRecipient[];
    }): Promise<Record<string, PublishResponse>>;
    /**
     * Invites a user to the group using their KeyPackage event (kind 443).
     *
     * This method:
     * 1. Validates the KeyPackage event (kind 443)
     * 2. Validates that the credential identity matches the event pubkey
     * 3. Builds an Add proposal using the KeyPackage
     * 4. Commits the proposal
     * 5. After commit ack, sends a Welcome message to the invitee via NIP-59 gift wrap
     *
     * @param keyPackageEvent - The KeyPackage event (kind 443) for the user to invite
     * @returns Promise resolving to the publish response from the relays
     * @throws Error if the event is not kind 443 or if the credential identity doesn't match
     */
    inviteByKeyPackageEvent(keyPackageEvent: NostrEvent): Promise<Record<string, PublishResponse>>;
    /**
     * Creates an incoming message callback that enforces admin-only commits.
     *
     * Per MIP-03, only admins can send commits. This callback:
     * - Accepts all proposals (they don't require admin privileges)
     * - For commits, verifies that the sender is in the group's admin list
     * - Rejects commits from non-admin senders
     *
     * @returns An IncomingMessageCallback that enforces admin verification
     */
    private createAdminVerificationCallback;
    /**
     * ingests an array of group messages and applies commits to the group state.
     *
     * Processing happens in two stages:
     * 1. Process all non-commit messages (proposals, application messages)
     *    - If a message fails to process, it's added to unreadable for retry
     * 2. Process commits according to MIP-03 (sorted by epoch, timestamp, event id)
     *    - Commits advance the epoch and update the group state
     *
     * After both stages, recursively retry unreadable messages until no more can be read.
     *
     * @param events - Array of Nostr events containing encrypted MLS messages
     * @param options - Options for controlling retry behavior
     * @param options.retryCount - Current retry attempt count (internal use)
     * @param options.maxRetries - Maximum number of retry attempts (default: 5)
     * @yields ProcessMessageResult - Either a new state (from commits/proposals) or an application message
     */
    ingest(events: NostrEvent[], options?: {
        retryCount?: number;
        maxRetries?: number;
    }): AsyncGenerator<ProcessMessageResult>;
    /** Destroys the group and purges the group history */
    destroy(): Promise<void>;
}
export {};
