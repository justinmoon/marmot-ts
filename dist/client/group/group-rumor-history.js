import { EventEmitter } from "eventemitter3";
import { deserializeApplicationRumor } from "../../core/group-message.js";
/** A group.history implementation that stores the parsed rumor events for a group and provies methods for querying */
export class GroupRumorHistory extends EventEmitter {
    backend;
    constructor(backend) {
        super();
        this.backend = backend;
    }
    /** Creates a new method that will create {@link GroupRumorHistory} instances for a group id */
    static makeFactory(backendFactory) {
        return (groupId) => new GroupRumorHistory(backendFactory(groupId));
    }
    /** Parses an MLS message and saves it as a rumor event */
    async saveMessage(message) {
        try {
            const rumor = deserializeApplicationRumor(message);
            await this.saveRumor(rumor);
        }
        catch (error) {
            // Failed to read rumor, skip saving
        }
    }
    /** Saves a new rumor event to the backend */
    async saveRumor(rumor) {
        await this.backend.addRumor(rumor);
        // Notify listeners that a new rumor has been added
        this.emit("rumor", rumor);
    }
    /** Purge all rumor events from the backend */
    async purgeMessages() {
        await this.backend.clear();
    }
    /** Request stored rumors by filters */
    async queryRumors(filter) {
        return this.backend.queryRumors(filter);
    }
    /**
     * Creates an async generator for paginated loading of historical rumor events.
     *
     * This method allows UI components to load historical messages in pages, enabling
     * infinite scroll or paginated UI patterns.
     *
     * @param filter - Optional filter to apply to the query
     * @yields Batches of Rumor events, with each batch containing up to `filter.limit` messages
     *
     * @example
     * ```ts
     * const generator = group.history.createPaginatedLoader(groupId, 50);
     * for await (const page of generator) {
     *   // Process page of messages
     *   console.log(`Loaded ${page.length} messages`);
     * }
     * ```
     */
    async *createPaginatedLoader(filter) {
        const limit = filter?.limit ?? 50;
        let cursor = filter?.until ?? undefined;
        while (true) {
            const rumors = await this.backend.queryRumors({
                ...filter,
                until: cursor,
                limit,
            });
            // If no rumors returned, we've reached the end
            if (rumors.length === 0)
                return rumors;
            // Find the oldest timestamp in the current page
            // and set it as the new `until` for the next page (going backwards)
            const oldest = Math.min(...rumors.map((rumor) => rumor.created_at));
            // Set the next `until` to be just before the oldest message
            // This ensures we get the next older page without duplicates
            if (!cursor || oldest < cursor)
                cursor = oldest - 1;
            // If we got fewer than the limit, we've reached the end
            if (rumors.length < limit) {
                return rumors;
            }
            else {
                yield rumors;
            }
        }
    }
}
//# sourceMappingURL=group-rumor-history.js.map